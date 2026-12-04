"use server";
import { cleanSource } from "@/lib/sources";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "@/lib/db";
import { sendTicketsEmail } from "@/lib/email";
import { limitByIp } from "@/lib/rate-limit";
import { clip, isEmail, isPhone } from "@/lib/validate";
import { checkCoupon, useCoupon } from "@/lib/coupons";
import {
  cancelPendingBooking, confirmPaidBooking, createConfirmedBooking, createPayoutTransfer, HOLD_MINUTES, newBookingId,
  releaseExpiredHolds, reserveSeats, splitAmount, type Line,
} from "@/lib/bookings";
import { createOrder, paymentsEnabled, razorpayKeyId, simulatePayments, verifyPaymentSignature } from "@/lib/razorpay";

export type Checkout = {
  bookingId: string; orderId: string; keyId: string; amountPaise: number;
  eventTitle: string; name: string; email: string; phone: string;
};
export type BookingState = { error?: string; checkout?: Checkout };
export type CouponState = { error?: string; code?: string; discount?: number; label?: string };
const MAX_PER_BOOKING = 10;

class UserError extends Error {}

/** Parse the basket sent by the form: [{ ticketTypeId, quantity }] */
function parseBasket(raw: unknown) {
  let arr: unknown;
  try { arr = JSON.parse(clip(raw, 5000) || "[]"); } catch { return null; }
  if (!Array.isArray(arr) || arr.length > 30) return null;
  const map = new Map<string, number>();
  for (const x of arr as { ticketTypeId?: unknown; quantity?: unknown }[]) {
    const id = clip(x?.ticketTypeId, 40);
    const q = Number(x?.quantity);
    if (!id || !Number.isInteger(q) || q < 0 || q > MAX_PER_BOOKING) return null;
    if (q > 0) map.set(id, (map.get(id) ?? 0) + q);
  }
  return [...map].map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));
}

const saleState = (t: { salesStart: Date | null; salesEnd: Date | null }, now = new Date()) =>
  t.salesStart && t.salesStart > now ? "NOT_STARTED" : t.salesEnd && t.salesEnd < now ? "ENDED" : "OPEN";

/** Build priced lines from the DB (prices never come from the browser). */
async function priceBasket(eventId: string, basket: { ticketTypeId: string; quantity: number }[]) {
  const types = await db.ticketType.findMany({ where: { eventId, id: { in: basket.map((b) => b.ticketTypeId) } } });
  if (types.length !== basket.length) throw new UserError("Please choose your tickets again.");
  const lines: Line[] = basket.map((b) => {
    const t = types.find((x) => x.id === b.ticketTypeId)!;
    const st = saleState(t);
    if (st === "NOT_STARTED") throw new UserError(`${t.name} tickets aren't on sale yet.`);
    if (st === "ENDED") throw new UserError(`${t.name} sales have ended.`);
    return { ticketTypeId: t.id, quantity: b.quantity, unitPrice: t.price };
  });
  return { lines, types, subtotal: lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0), count: lines.reduce((s, l) => s + l.quantity, 0) };
}

/** "Apply" button: check a coupon against the current basket (no use is counted yet). */
export async function previewCoupon(_: CouponState, form: FormData): Promise<CouponState> {
  const rl = await limitByIp("coupon", 20, 10 * 60 * 1000);
  if (!rl.ok) return { error: "Too many tries. Please wait a few minutes." };
  const basket = parseBasket(form.get("basket"));
  const eventId = clip(form.get("eventId"), 40);
  if (!basket?.length) return { error: "Choose your tickets first." };
  try {
    const { subtotal, count } = await priceBasket(eventId, basket);
    const r = await checkCoupon(db, clip(form.get("coupon"), 40), eventId, count, subtotal);
    if ("error" in r) return { error: r.error };
    return { code: r.coupon.code, discount: r.discount, label: r.label };
  } catch (e) {
    return { error: e instanceof UserError ? e.message : "Couldn't check that code." };
  }
}

export async function bookTickets(_: BookingState, form: FormData): Promise<BookingState> {
  // Bots fill hidden fields; humans don't.
  if (clip(form.get("website"), 100)) return { error: "Something went wrong. Please try again." };
  const rl = await limitByIp("book", 8, 10 * 60 * 1000);
  if (!rl.ok) return { error: `Too many attempts. Please wait ${Math.ceil(rl.retryAfter / 60)} min and try again.` };

  const eventId = clip(form.get("eventId"), 40);
  const basket = parseBasket(form.get("basket"));
  const couponCode = clip(form.get("coupon"), 40);
  const name = clip(form.get("name"), 80);
  const email = clip(form.get("email"), 254).toLowerCase();
  const phone = clip(form.get("phone"), 20);
  const source = cleanSource(form.get("source")); // where the customer came from (Instagram, WhatsApp, ...)

  if (!basket || basket.length === 0) return { error: "Please choose at least one ticket." };
  const count = basket.reduce((s, b) => s + b.quantity, 0);
  if (count > MAX_PER_BOOKING) return { error: `You can book up to ${MAX_PER_BOOKING} tickets at a time.` };
  if (form.get("agree") !== "on") return { error: "Please accept the Terms and Refund Policy to continue." };
  if (name.length < 2) return { error: "Please enter your full name." };
  if (!isEmail(email)) return { error: "Please enter a valid email address." };
  if (!isPhone(phone)) return { error: "Please enter a valid phone number (needed to manage your booking)." };

  await releaseExpiredHolds();

  let result: { redirectTo?: string; emailFor?: string; pending?: { id: string; amountPaise: number; title: string } };
  try {
    result = await db.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId }, include: { client: true } });
      if (!event || event.status !== "PUBLISHED") throw new UserError("This event is not available for booking.");
      if ((event.endDate ?? event.startDate) < new Date()) throw new UserError("This event has already ended.");
      const { lines, types, subtotal } = await priceBasket(eventId, basket);

      for (const l of lines) {
        if (!(await reserveSeats(tx, l.ticketTypeId, l.quantity))) {
          const t = types.find((x) => x.id === l.ticketTypeId)!;
          const left = Math.max(0, t.quantity - t.sold);
          throw new UserError(left === 0 ? `${t.name} is sold out.` : `Only ${left} ${t.name} ticket(s) left.`);
        }
      }

      let discount = 0;
      let coupon: { id: string; code: string } | null = null;
      if (couponCode) {
        const r = await checkCoupon(tx, couponCode, eventId, count, subtotal);
        if ("error" in r) throw new UserError(r.error);
        if (!(await useCoupon(tx, r.coupon.id, r.coupon.maxUses))) throw new UserError("This coupon has been fully used.");
        discount = r.discount;
        coupon = r.coupon;
      }
      const total = subtotal - discount;
      const base = {
        eventId, name, email, phone, quantity: count, subtotal, discount, total,
        couponId: coupon?.id ?? null, couponCode: coupon?.code ?? null, source,
      };

      // Free (or 100% discounted) → confirmed immediately
      if (total === 0) {
        const b = await createConfirmedBooking(tx, base, lines);
        return { redirectTo: `/t/${b.id}`, emailFor: b.id };
      }
      const split = splitAmount(total, event.client.commissionPercent);
      if (simulatePayments()) {
        const b = await createConfirmedBooking(tx, { ...base, simulated: true, platformFee: split.feePaise, payoutAmount: split.payoutPaise }, lines);
        return { redirectTo: `/t/${b.id}`, emailFor: b.id };
      }
      if (!paymentsEnabled()) throw new UserError("Online payments are not available right now. Please contact the organizer.");

      const id = newBookingId();
      await tx.booking.create({
        data: { ...base, id, status: "PENDING", expiresAt: new Date(Date.now() + HOLD_MINUTES * 60000), platformFee: split.feePaise, payoutAmount: split.payoutPaise, items: { create: lines } },
      });
      return { pending: { id, amountPaise: split.totalPaise, title: event.title } };
    });
  } catch (e) {
    return { error: e instanceof UserError ? e.message : "Something went wrong. Please try again." };
  }

  if (result.emailFor) { const id = result.emailFor; after(() => sendTicketsEmail(id)); }
  if (result.redirectTo) redirect(result.redirectTo);

  // Create the Razorpay order outside the DB transaction (network call)
  const p = result.pending!;
  try {
    const order = await createOrder({ amountPaise: p.amountPaise, receipt: p.id, notes: { booking_id: p.id, event: p.title.slice(0, 60) } });
    await db.booking.update({ where: { id: p.id }, data: { rzpOrderId: order.id } });
    return { checkout: { bookingId: p.id, orderId: order.id, keyId: razorpayKeyId(), amountPaise: p.amountPaise, eventTitle: p.title, name, email, phone } };
  } catch {
    await cancelPendingBooking(p.id);
    return { error: "Could not start the payment. Please try again." };
  }
}

/** Called by the browser after Razorpay Checkout succeeds. Signature is verified server-side. */
export async function verifyPayment(input: { bookingId: string; orderId: string; paymentId: string; signature: string }): Promise<{ error?: string }> {
  const rl = await limitByIp("verify", 20, 10 * 60 * 1000);
  if (!rl.ok) return { error: "Too many attempts." };
  const bookingId = clip(input.bookingId, 64), orderId = clip(input.orderId, 64), paymentId = clip(input.paymentId, 64), signature = clip(input.signature, 128);
  const b = await db.booking.findUnique({ where: { id: bookingId } });
  if (!b || !b.rzpOrderId || b.rzpOrderId !== orderId || !verifyPaymentSignature(orderId, paymentId, signature)) {
    return { error: "Payment could not be verified. If money was deducted, it will be confirmed automatically or refunded." };
  }
  const done = await confirmPaidBooking(b.id, paymentId);
  if (done?.status === "CONFIRMED") {
    await createPayoutTransfer(b.id);
    after(() => sendTicketsEmail(b.id));
  }
  if (done?.status !== "CONFIRMED") return { error: "Payment received, but seats ran out while you were paying. The organizer will refund you in full." };
  redirect(`/t/${b.id}`);
}

/** Checkout closed without paying → free the held seats now. */
export async function abandonPayment(bookingId: string) {
  if (!(await limitByIp("abandon", 30, 10 * 60 * 1000)).ok) return;
  await cancelPendingBooking(clip(bookingId, 64));
}
