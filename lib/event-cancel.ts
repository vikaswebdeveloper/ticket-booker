import { reportError } from "./errors";
import "server-only";
import { db } from "./db";
import { refundPayment } from "./razorpay";
import { esc, sendMail, simpleEmail } from "./email";
import { formatDateTime, formatPaise } from "./utils";
import { releaseExpiredHolds, cancelPendingBooking } from "./bookings";

/**
 * Refund and cancel every booking of a cancelled event. Safe to run again: bookings that
 * were already handled are skipped, so a second run only retries the ones that failed.
 *
 * Money: the customer gets back everything still unrefunded. The client's transfer is pulled
 * back in full (reverse_all). Razorpay does not return its gateway fee, so that fee is added to
 * the client's `feeDuePaise` and deducted from their next payouts (the client absorbs it).
 */
export async function refundCancelledEvent(eventId: string) {
  const event = await db.event.findUnique({ where: { id: eventId }, include: { client: true } });
  if (!event || event.status !== "CANCELLED") return { refunded: 0, failed: 0, emailed: 0 };

  await releaseExpiredHolds();
  const pendings = await db.booking.findMany({ where: { eventId, status: "PENDING" }, select: { id: true } });
  for (const p of pendings) await cancelPendingBooking(p.id);
  await db.waitlistEntry.updateMany({ where: { eventId, status: { in: ["WAITING", "NOTIFIED"] } }, data: { status: "REMOVED" } });

  const bookings = await db.booking.findMany({ where: { eventId, status: { in: ["CONFIRMED", "NEEDS_REFUND"] } } });
  let refunded = 0, failed = 0, emailed = 0;

  for (const b of bookings) {
    const remaining = b.total * 100 - b.refundedAmount;
    const realMoney = !!b.rzpPaymentId && !b.simulated && remaining > 0;
    let refundId: string | null = null;
    if (realMoney) {
      try {
        refundId = (await refundPayment(b.rzpPaymentId!, remaining, { booking_id: b.id, reason: "event_cancelled" }, true)).id;
      } catch (e) {
        void reportError("refund", e, `Event cancellation refund for booking ${b.id}`);
        failed++;
        continue; // stays CONFIRMED → retried next run
      }
    }
    const done = await db.$transaction(async (tx) => {
      const r = await tx.booking.updateMany({
        where: { id: b.id, status: { in: ["CONFIRMED", "NEEDS_REFUND"] } },
        data: {
          status: realMoney || b.total > 0 ? "REFUNDED" : "CANCELLED",
          rzpRefundId: refundId ?? b.rzpRefundId,
          refundedAmount: b.total * 100,
          platformFee: 0,
          payoutAmount: 0,
        },
      });
      if (r.count === 0) return false;
      await tx.ticket.updateMany({ where: { bookingId: b.id, cancelledAt: null }, data: { cancelledAt: new Date() } });
      await tx.cancelRequest.updateMany({ where: { bookingId: b.id, status: "PENDING" }, data: { status: "REJECTED", decidedAt: new Date(), ownerNote: "Event cancelled - booking fully refunded" } });
      if (realMoney && b.gatewayFee > 0) {
        await tx.client.update({ where: { id: event.clientId }, data: { feeDuePaise: { increment: b.gatewayFee } } });
      }
      return true;
    });
    if (!done) continue;
    refunded++;

    try {
      const amount = remaining > 0 && b.total > 0 ? formatPaise(remaining) : null;
      await sendMail({
        to: { name: b.name, address: b.email },
        subject: `Cancelled: ${event.title}`,
        html: simpleEmail(
          "This event has been cancelled",
          `<p style="margin:0 0 12px">Hi ${esc(b.name.split(" ")[0])},</p>
           <p style="margin:0 0 12px">We're sorry - <b>${esc(event.title)}</b> (${esc(formatDateTime(event.startDate))} IST) has been cancelled by the organiser.</p>
           ${event.cancelReason ? `<p style="margin:0 0 12px">Reason: ${esc(event.cancelReason)}</p>` : ""}
           ${amount ? `<p style="margin:0 0 12px">A full refund of <b>${esc(amount)}</b> has been issued to your original payment method. It usually arrives within 5-7 working days.</p>` : `<p style="margin:0 0 12px">Your tickets have been cancelled.</p>`}
           <p style="margin:0">Your QR tickets will no longer work. Booking ID: <span style="font-family:Menlo,Consolas,monospace">${esc(b.id)}</span></p>`,
        ),
        text: `${event.title} has been cancelled. ${amount ? `A full refund of ${amount} has been issued.` : "Your tickets have been cancelled."} Booking ID: ${b.id}`,
      });
      emailed++;
    } catch (e) {
      void reportError("email", e, `Event cancellation email for booking ${b.id}`);
    }
  }
  return { refunded, failed, emailed };
}
