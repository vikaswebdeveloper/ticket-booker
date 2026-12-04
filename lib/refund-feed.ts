import "server-only";
import { db } from "./db";

export type RefundRow = { id: string; when: Date; name: string; event: string; tickets: number; amount: number; kind: "Ticket cancellation" | "Full refund" | "Event cancelled" };

/**
 * Recent money going back to customers (paise), newest first:
 * approved 50% ticket cancellations + whole-booking refunds (owner refund or cancelled event).
 */
export async function recentRefunds(opts: { eventId?: string; clientId?: string; take?: number } = {}) {
  const take = opts.take ?? 6;
  const evWhere = opts.eventId ? { eventId: opts.eventId } : opts.clientId ? { event: { clientId: opts.clientId } } : {};
  const [cancels, full] = await Promise.all([
    db.cancelRequest.findMany({
      where: { status: "APPROVED", booking: evWhere },
      orderBy: { decidedAt: "desc" },
      take,
      include: { _count: { select: { tickets: true } }, booking: { select: { name: true, event: { select: { title: true } } } } },
    }),
    db.booking.findMany({
      where: { ...evWhere, status: { in: ["REFUNDED", "CANCELLED"] }, refundedAmount: { gt: 0 } },
      orderBy: { updatedAt: "desc" },
      take,
      include: { event: { select: { title: true, status: true } }, cancelRequests: { where: { status: "APPROVED" }, select: { refundAmount: true, _count: { select: { tickets: true } } } } },
    }),
  ]);
  const rows: RefundRow[] = [
    ...cancels.filter((c) => c.refundAmount > 0).map((c) => ({ id: "c" + c.id, when: c.decidedAt ?? c.createdAt, name: c.booking.name, event: c.booking.event.title, tickets: c._count.tickets, amount: c.refundAmount, kind: "Ticket cancellation" as const })),
    ...full
      .map((b) => ({
        id: "b" + b.id,
        when: b.updatedAt,
        name: b.name,
        event: b.event.title,
        tickets: b.quantity - b.cancelRequests.reduce((s, c) => s + c._count.tickets, 0),
        amount: b.refundedAmount - b.cancelRequests.reduce((s, c) => s + c.refundAmount, 0),
        kind: (b.event.status === "CANCELLED" ? "Event cancelled" : "Full refund") as RefundRow["kind"],
      }))
      .filter((r) => r.amount > 0),
  ];
  return rows.sort((a, b) => +b.when - +a.when).slice(0, take);
}
