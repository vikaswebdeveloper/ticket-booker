import { reportError } from "./errors";
import { notifyLiveChange } from "./live";
import "server-only";
import { randomBytes } from "crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { generateTicketCode } from "./utils";
import { releaseCoupon } from "./coupons";
import { markWaitlistBooked, notifyWaitlistLater } from "./waitlist";

export const HOLD_MINUTES = 5; // seats held while the customer is paying
export const newBookingId = () => randomBytes(24).toString("base64url"); // 192-bit, unguessable

type Tx = Prisma.TransactionClient;
export type Line = { ticketTypeId: string; quantity: number; unitPrice: number }; // unitPrice in rupees

/**
 * One ticket row per seat, each carrying what was actually paid for it.
 * A coupon discount is spread over the tickets in proportion to their price (sums exactly to the total).
 */
export function ticketRows(bookingId: string, eventId: string, lines: Line[], totalRupees: number) {
  const seats = lines.flatMap((l) => Array.from({ length: l.quantity }, () => ({ ticketTypeId: l.ticketTypeId, base: l.unitPrice * 100 })));
  const subtotal = seats.reduce((s, x) => s + x.base, 0);
  const target = totalRupees * 100;
  let given = 0;
  return seats.map((x, i) => {
    const price = i === seats.length - 1 ? target - given : subtotal ? Math.round((x.base * target) / subtotal) : 0;
    given += price;
    return { code: generateTicketCode(), bookingId, eventId, ticketTypeId: x.ticketTypeId, pricePaise: price };
  });
}

/** Try to reserve seats atomically. Returns false if not enough are left. */
export async function reserveSeats(tx: Tx, ticketTypeId: string, qty: number) {
  const tt = await tx.ticketType.findUnique({ where: { id: ticketTypeId } });
  if (!tt) return false;
  const r = await tx.ticketType.updateMany({ where: { id: ticketTypeId, sold: { lte: tt.quantity - qty } }, data: { sold: { increment: qty } } });
  return r.count === 1;
}

async function releaseSeats(tx: Tx, bookingId: string) {
  const items = await tx.bookingItem.findMany({ where: { bookingId } });
  for (const it of items) await tx.ticketType.update({ where: { id: it.ticketTypeId }, data: { sold: { decrement: it.quantity } } });
  return items.map((i) => i.ticketTypeId);
}

/** Release seats (and coupon uses) held by unpaid bookings whose hold expired. Safe to call often. */
export async function releaseExpiredHolds() {
  const stale = await db.booking.findMany({ where: { status: "PENDING", expiresAt: { lt: new Date() } }, select: { id: true, couponId: true } });
  for (const b of stale) {
    await db.$transaction(async (tx) => {
      const r = await tx.booking.updateMany({ where: { id: b.id, status: "PENDING" }, data: { status: "EXPIRED" } });
      if (r.count === 1) { notifyWaitlistLater(await releaseSeats(tx, b.id)); await releaseCoupon(tx, b.couponId); }
    });
  }
}

/** Customer closed the payment window → free the seats immediately. */
export async function cancelPendingBooking(id: string) {
  await db.$transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id } });
    if (!b) return;
    const r = await tx.booking.updateMany({ where: { id, status: "PENDING" }, data: { status: "FAILED" } });
    if (r.count === 1) { notifyWaitlistLater(await releaseSeats(tx, id)); await releaseCoupon(tx, b.couponId); }
  });
}

/**
 * Mark a booking as paid and issue its QR tickets. Idempotent - the checkout callback and the
 * webhook may both call it. If the hold had already expired, seats are re-reserved; if that's no
 * longer possible the booking is flagged NEEDS_REFUND for the owner.
 */
export async function confirmPaidBooking(bookingId: string, paymentId: string) {
  return db.$transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id: bookingId }, include: { items: true } });
    if (!b) return null;
    if (b.status === "CONFIRMED" || b.status === "REFUNDED" || b.status === "NEEDS_REFUND") return b;

    if (b.status !== "PENDING") {
      for (const it of b.items) {
        if (!(await reserveSeats(tx, it.ticketTypeId, it.quantity))) {
          // roll back what we just re-reserved, then flag for refund
          for (const done of b.items.slice(0, b.items.indexOf(it))) await tx.ticketType.update({ where: { id: done.ticketTypeId }, data: { sold: { decrement: done.quantity } } });
          return tx.booking.update({ where: { id: b.id }, data: { status: "NEEDS_REFUND", rzpPaymentId: paymentId, paidAt: new Date() } });
        }
      }
    }
    if (b.status !== "PENDING" && b.couponId) await tx.coupon.update({ where: { id: b.couponId }, data: { usedCount: { increment: 1 } } }); // its use was released on expiry
    const r = await tx.booking.updateMany({
      where: { id: b.id, status: { in: ["PENDING", "EXPIRED", "FAILED"] } },
      data: { status: "CONFIRMED", rzpPaymentId: paymentId, paidAt: new Date(), expiresAt: null },
    });
    if (r.count === 1) {
      await tx.ticket.createMany({ data: ticketRows(b.id, b.eventId, b.items, b.total) });
      await markWaitlistBooked(b.eventId, b.email, tx);
      notifyLiveChange(); // open dashboards update at once
    }
    return tx.booking.findUnique({ where: { id: b.id } });
  });
}

/** Free or simulated bookings: confirm instantly with tickets. */
export async function createConfirmedBooking(tx: Tx, data: Omit<Prisma.BookingUncheckedCreateInput, "id" | "status" | "items">, lines: Line[]) {
  const id = newBookingId();
  const b = await tx.booking.create({ data: { ...data, id, status: "CONFIRMED", paidAt: new Date(), items: { create: lines } } });
  await tx.ticket.createMany({ data: ticketRows(b.id, b.eventId, lines, b.total) });
  await markWaitlistBooked(b.eventId, b.email, tx);
  notifyLiveChange();
  return b;
}

export const CANCEL_WINDOW_HOURS = 48; // customers can request cancellation until 48h before the event
export const CANCEL_REFUND_RATIO = 0.5; // they get 50% of the cancelled tickets back

/** Refund for cancelled tickets, in paise: 50% of what was paid, rounded DOWN to a whole rupee. */
export const cancelRefundPaise = (paidPaise: number) => Math.floor((paidPaise * CANCEL_REFUND_RATIO) / 100) * 100;
export const PAYOUT_HOLD_DAYS = 2; // client payouts are released 2 days after the event ends


/**
 * After capture: send the client's share to their Linked Account.
 * Client share = total − your commission − Razorpay's exact fee (the client bears the gateway fee).
 * Idempotent: the DB "claim" makes sure only one caller (checkout callback or webhook) creates the transfer.
 */
export async function createPayoutTransfer(bookingId: string) {
  const { capturePayment, createTransfer, fetchPayment, paymentsEnabled } = await import("./razorpay");
  if (!paymentsEnabled()) return;
  const claim = await db.booking.updateMany({ where: { id: bookingId, status: "CONFIRMED", simulated: false, transferStatus: null, rzpPaymentId: { not: null } }, data: { transferStatus: "CREATING" } });
  if (claim.count === 0) return;

  const b = await db.booking.findUnique({ where: { id: bookingId }, include: { event: { include: { client: true } } } });
  if (!b?.rzpPaymentId) return;
  try {
    let p = await fetchPayment(b.rzpPaymentId);
    if (p.status === "authorized") p = await capturePayment(p.id, b.total * 100);
    const totalPaise = b.total * 100;
    const commission = Math.round((totalPaise * b.event.client.commissionPercent) / 100);
    const fee = p.fee ?? 0; // includes GST on the fee
    let payout = Math.max(0, totalPaise - commission - fee);
    // fees the client owes (e.g. from a cancelled event) are recovered from this payout first
    const owed = Math.min(b.event.client.feeDuePaise, payout);
    if (owed > 0) {
      const took = await db.client.updateMany({ where: { id: b.event.clientId, feeDuePaise: { gte: owed } }, data: { feeDuePaise: { decrement: owed } } });
      if (took.count === 1) payout -= owed;
    }
    const holdUntil = new Date((b.event.endDate ?? b.event.startDate).getTime() + PAYOUT_HOLD_DAYS * 86400000);
    const account = b.event.client.razorpayAccountId;

    if (!account || payout === 0) {
      await db.booking.update({ where: { id: b.id }, data: { transferStatus: "NO_ACCOUNT", gatewayFee: fee, platformFee: commission + (totalPaise - commission - fee - payout), payoutAmount: payout } });
      return;
    }
    const t = await createTransfer(p.id, account, payout, holdUntil, { booking_id: b.id, event: b.event.title.slice(0, 60) });
    await db.booking.update({
      where: { id: b.id },
      data: { transferStatus: "CREATED", rzpTransferId: t.items?.[0]?.id ?? null, gatewayFee: fee, platformFee: commission + (totalPaise - commission - fee - payout), payoutAmount: payout, payoutHoldUntil: holdUntil },
    });
  } catch (e) {
    void reportError("transfer", e, `Payout transfer for booking ${bookingId}`);
    await db.booking.update({ where: { id: bookingId }, data: { transferStatus: "FAILED" } });
  }
}

/** Split: client receives total − commission; platform keeps the commission. */
export function splitAmount(totalRupees: number, commissionPercent: number) {
  const pct = Math.min(Math.max(commissionPercent, 0), 100);
  const fee = Math.round((totalRupees * pct) / 100 * 100) / 100; // rupees with paise
  const feePaise = Math.round(fee * 100);
  const totalPaise = totalRupees * 100;
  return { totalPaise, feePaise, payoutPaise: totalPaise - feePaise };
}
