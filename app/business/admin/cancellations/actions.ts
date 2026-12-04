"use server";
import { reportError } from "@/lib/errors";
import { logActivity } from "@/lib/activity";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { clip } from "@/lib/validate";
import { refundPayment, reverseTransfer } from "@/lib/razorpay";
import { countByType } from "@/lib/items";
import { notifyWaitlistLater } from "@/lib/waitlist";

export type DecideState = { error?: string };

/**
 * Approve: refund 50% of the cancelled tickets, put the seats back on sale.
 * Money split stays "like a normal sale": the client returns their share of the refunded amount
 * (reversal from their linked account), the platform funds its commission share.
 */
export async function approveCancellation(id: string): Promise<DecideState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const r = await db.cancelRequest.findUnique({ where: { id }, include: { tickets: true, booking: true } });
  if (!r || r.status !== "PENDING") return { error: "This request was already handled." };
  const b = r.booking;
  const active = r.tickets.filter((t) => !t.cancelledAt);
  if (active.some((t) => t.checkedInAt)) return { error: "A ticket in this request was already used at the gate - reject it instead." };

  let refundId: string | null = null;
  let reversalId: string | null = null;
  try {
    if (r.refundAmount > 0 && b.rzpPaymentId && !b.simulated) {
      const totalPaise = b.total * 100;
      // client's share of the refund = everything except the platform's commission share
      const reversal = b.rzpTransferId ? r.refundAmount - Math.round((r.refundAmount * b.platformFee) / totalPaise) : 0;
      if (b.rzpTransferId && reversal > 0) reversalId = (await reverseTransfer(b.rzpTransferId, reversal)).id;
      refundId = (await refundPayment(b.rzpPaymentId, r.refundAmount, { booking_id: b.id, cancel_request: r.id })).id;
    }
  } catch (e) {
    await reportError("refund", e, `Approving cancellation ${r.id} of booking ${b.id}`);
    return { error: "Razorpay could not process the refund. Nothing was changed - please try again." };
  }

  await db.$transaction(async (tx) => {
    const claimed = await tx.cancelRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "APPROVED", decidedAt: new Date(), rzpRefundId: refundId, rzpReversalId: reversalId } });
    if (claimed.count === 0) return;
    await tx.ticket.updateMany({ where: { id: { in: active.map((t) => t.id) } }, data: { cancelledAt: new Date() } });
    if (!b.comp) for (const g of countByType(active)) await tx.ticketType.update({ where: { id: g.ticketTypeId }, data: { sold: { decrement: g.count } } }); // seats back on sale
    const totalPaise = b.total * 100;
    const platformShare = Math.round((r.refundAmount * b.platformFee) / Math.max(totalPaise, 1));
    const left = await tx.ticket.count({ where: { bookingId: b.id, cancelledAt: null } });
    await tx.booking.update({
      where: { id: b.id },
      data: {
        refundedAmount: { increment: r.refundAmount },
        platformFee: { decrement: platformShare },
        payoutAmount: { decrement: r.refundAmount - platformShare },
        ...(left === 0 && { status: "REFUNDED" }),
      },
    });
  });
  if (!b.comp) notifyWaitlistLater(active.map((t) => t.ticketTypeId)); // seats are back on sale
  await logActivity({ action: "cancel.approve", summary: `Approved ${b.name}'s cancellation of ${active.length} ticket${active.length === 1 ? "" : "s"}`, eventId: b.eventId, targetId: b.id, amountPaise: r.refundAmount });
  revalidatePath("/business/admin", "layout");
  return {};
}

export async function rejectCancellation(id: string, form: FormData): Promise<void> {
  if (!(await getOwner())) return;
  await db.$transaction(async (tx) => {
    const r = await tx.cancelRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "REJECTED", decidedAt: new Date(), ownerNote: clip(form.get("note"), 300) || null } });
    if (r.count) await tx.ticket.updateMany({ where: { cancelRequestId: id, cancelledAt: null }, data: { cancelRequestId: null } }); // tickets stay valid
  });
  const req = await db.cancelRequest.findUnique({ where: { id }, select: { bookingId: true, ownerNote: true, booking: { select: { name: true, eventId: true } } } });
  if (req) await logActivity({ action: "cancel.reject", summary: `Rejected ${req.booking.name}'s cancellation request${req.ownerNote ? ` ("${req.ownerNote}")` : ""}`, eventId: req.booking.eventId, targetId: req.bookingId });
  revalidatePath("/business/admin", "layout");
}
