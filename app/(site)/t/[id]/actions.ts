"use server";
import { notifyLiveChange } from "@/lib/live";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { limitByIp } from "@/lib/rate-limit";
import { clip } from "@/lib/validate";
import { CANCEL_WINDOW_HOURS, cancelRefundPaise } from "@/lib/bookings";

export type CancelState = { error?: string; ok?: boolean };

/** Customer asks to cancel some tickets. Nothing is refunded until the owner approves. */
export async function requestCancellation(bookingId: string, _: CancelState, form: FormData): Promise<CancelState> {
  const rl = await limitByIp("cancel", 6, 60 * 60 * 1000);
  if (!rl.ok) return { error: "Too many requests. Please try again later." };

  const reason = clip(form.get("reason"), 500);
  const ticketIds = form.getAll("ticketIds").map((v) => clip(v, 40)).filter(Boolean);
  if (ticketIds.length === 0) return { error: "Select at least one ticket to cancel." };

  const b = await db.booking.findUnique({ where: { id: clip(bookingId, 64) }, include: { event: true, tickets: true } });
  if (!b || b.status !== "CONFIRMED") return { error: "This booking can't be cancelled." };
  if (b.event.startDate.getTime() - Date.now() < CANCEL_WINDOW_HOURS * 3600 * 1000)
    return { error: `Cancellations close ${CANCEL_WINDOW_HOURS} hours before the event starts.` };

  const eligible = b.tickets.filter((t) => ticketIds.includes(t.id) && !t.cancelledAt && !t.checkedInAt && !t.cancelRequestId);
  if (eligible.length !== ticketIds.length) return { error: "Some selected tickets are already cancelled, used or under review." };

  await db.$transaction(async (tx) => {
    const req = await tx.cancelRequest.create({
      data: { bookingId: b.id, reason: reason || null, refundAmount: cancelRefundPaise(eligible.reduce((s, t) => s + t.pricePaise, 0)) },
    });
    await tx.ticket.updateMany({ where: { id: { in: eligible.map((t) => t.id) }, cancelRequestId: null }, data: { cancelRequestId: req.id } });
  });
  revalidatePath(`/t/${b.id}`);
  notifyLiveChange();
  return { ok: true };
}
