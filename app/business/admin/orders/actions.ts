"use server";
import { logActivity } from "@/lib/activity";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { refundPayment } from "@/lib/razorpay";
import { countByType } from "@/lib/items";
import { notifyWaitlistLater } from "@/lib/waitlist";
import { createPayoutTransfer } from "@/lib/bookings";
import { sendTicketsEmail } from "@/lib/email";

/** Refund (paid) or cancel (free/simulated) a booking: cancels its tickets and frees the seats. */
export async function refundBooking(id: string): Promise<void> {
  if (!(await getOwner())) return;
  const b = await db.booking.findUnique({ where: { id } });
  if (!b || !["CONFIRMED", "NEEDS_REFUND"].includes(b.status)) return;

  let refundId: string | null = null;
  const remaining = b.total * 100 - b.refundedAmount; // partial cancellations may already have been refunded
  if (b.rzpPaymentId && !b.simulated && remaining > 0) {
    // full refund (e.g. event cancelled): reverse_all pulls back whatever is left of the client's transfer
    const r = await refundPayment(b.rzpPaymentId, remaining, { booking_id: b.id }, true);
    refundId = r.id;
  }
  await db.$transaction(async (tx) => {
    const r = await tx.booking.updateMany({
      where: { id, status: { in: ["CONFIRMED", "NEEDS_REFUND"] } },
      data: { status: refundId ? "REFUNDED" : "CANCELLED", rzpRefundId: refundId, refundedAmount: { increment: Math.max(remaining, 0) } },
    });
    if (r.count === 1 && b.status === "CONFIRMED") {
      const active = await tx.ticket.findMany({ where: { bookingId: id, cancelledAt: null }, select: { ticketTypeId: true } });
      await tx.ticket.updateMany({ where: { bookingId: id, cancelledAt: null }, data: { cancelledAt: new Date() } });
      if (!b.comp) {
        for (const g of countByType(active)) await tx.ticketType.update({ where: { id: g.ticketTypeId }, data: { sold: { decrement: g.count } } });
        notifyWaitlistLater(active.map((t) => t.ticketTypeId));
      }
      await tx.cancelRequest.updateMany({ where: { bookingId: id, status: "PENDING" }, data: { status: "REJECTED", decidedAt: new Date(), ownerNote: "Whole booking refunded" } });
    }
  });
  await logActivity({ action: refundId ? "refund.booking" : "cancel.booking", summary: `${refundId ? "Refunded" : "Cancelled"} the whole booking of ${b.name}${remaining > 0 && refundId ? "" : " (no money to refund)"}`, eventId: b.eventId, targetId: b.id, amountPaise: refundId ? remaining : null });
  revalidatePath("/business/admin", "layout");
}

/** A transfer to the client failed (e.g. linked account not active yet) → try again. */
export async function retryPayout(id: string): Promise<void> {
  if (!(await getOwner())) return;
  await db.booking.updateMany({ where: { id, transferStatus: { in: ["FAILED", "NO_ACCOUNT"] } }, data: { transferStatus: null } });
  await createPayoutTransfer(id);
  await logActivity({ action: "payout.retry", summary: `Retried the client payout of booking ${id.slice(0, 8)}`, targetId: id });
  revalidatePath("/business/admin/orders");
}

/** Send the tickets email again (e.g. customer didn't receive it, or SMTP was down). */
export async function resendTickets(id: string): Promise<void> {
  if (!(await getOwner())) return;
  await db.booking.updateMany({ where: { id, status: "CONFIRMED" }, data: { ticketsEmailedAt: null } });
  await sendTicketsEmail(id);
  revalidatePath("/business/admin/orders");
}
