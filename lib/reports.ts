import "server-only";
import { db } from "./db";

/** "2026-12-01" (IST day) → Date range covering whole IST days. */
export function istRange(from?: string, to?: string) {
  const ok = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
  return {
    start: ok(from) ? new Date(`${from}T00:00:00+05:30`) : null,
    end: ok(to) ? new Date(`${to}T23:59:59.999+05:30`) : null,
  };
}

export async function reportData(from?: string, to?: string, eventId?: string) {
  const { start, end } = istRange(from, to);
  const when = start || end ? { gte: start ?? undefined, lte: end ?? undefined } : undefined;
  const ev = eventId ? { eventId } : {};

  const bookings = await db.booking.findMany({
    where: { ...ev, ...(when && { createdAt: when }) },
    orderBy: { createdAt: "asc" },
    include: { event: { include: { client: true } }, ticketType: true, items: { include: { ticketType: true } }, cancelRequests: { where: { status: "APPROVED" } } },
  });
  const paid = bookings.filter((b) => b.status === "CONFIRMED" || b.status === "REFUNDED" || b.status === "NEEDS_REFUND");

  // refunds: approved partial cancellations + whole-booking refunds, dated when they happened
  const cancels = await db.cancelRequest.findMany({
    where: { status: "APPROVED", ...(when && { decidedAt: when }), ...(eventId && { booking: { eventId } }) },
    include: { booking: { include: { event: true } }, tickets: { select: { code: true } } },
    orderBy: { decidedAt: "asc" },
  });
  const fullRefunds = await db.booking.findMany({
    where: { ...ev, status: { in: ["REFUNDED", "CANCELLED"] }, rzpRefundId: { not: null }, ...(when && { updatedAt: when }) },
    include: { event: true, cancelRequests: { where: { status: "APPROVED" } } },
  });
  const refunds = [
    ...cancels.map((c) => ({ date: c.decidedAt!, kind: "Ticket cancellation (50%)", bookingId: c.bookingId, name: c.booking.name, email: c.booking.email, event: c.booking.event.title, tickets: c.tickets.map((t) => t.code).join(" "), amount: c.refundAmount, refundId: c.rzpRefundId ?? "" })),
    ...fullRefunds
      .map((b) => ({ date: b.updatedAt, kind: "Full booking refund", bookingId: b.id, name: b.name, email: b.email, event: b.event.title, tickets: "all remaining", amount: b.refundedAmount - b.cancelRequests.reduce((s, c) => s + c.refundAmount, 0), refundId: b.rzpRefundId ?? "" }))
      .filter((r) => r.amount > 0),
  ].sort((a, b) => +a.date - +b.date);

  const sum = (f: (b: (typeof paid)[number]) => number) => paid.reduce((s, b) => s + f(b), 0);
  const totals = {
    orders: paid.length,
    tickets: sum((b) => b.quantity),
    gross: sum((b) => b.total * 100), // customers paid (paise)
    discounts: sum((b) => b.discount * 100),
    refunded: sum((b) => b.refundedAmount),
    commission: sum((b) => b.platformFee),
    gatewayFee: sum((b) => b.gatewayFee),
    payout: sum((b) => b.payoutAmount),
  };

  // sales by where the customer came from (Instagram, WhatsApp, ...), confirmed and not comp passes
  const bySource = new Map<string, { source: string | null; orders: number; tickets: number; revenue: number }>();
  for (const b of paid) {
    if (b.status !== "CONFIRMED" || b.comp) continue;
    const key = b.source ?? "";
    const row = bySource.get(key) ?? { source: b.source, orders: 0, tickets: 0, revenue: 0 };
    row.orders++; row.tickets += b.quantity; row.revenue += b.total;
    bySource.set(key, row);
  }
  const sources = [...bySource.values()].sort((a, b) => b.revenue - a.revenue || b.orders - a.orders);

  // per event (= per client payout)
  const byEvent = new Map<string, { event: string; client: string; account: string; date: Date; endsAt: Date; orders: number; tickets: number; gross: number; discounts: number; refunded: number; commission: number; gatewayFee: number; payout: number }>();
  for (const b of paid) {
    const e = b.event;
    const row = byEvent.get(e.id) ?? { event: e.title, client: e.client.company || e.client.name, account: e.client.razorpayAccountId ?? "", date: e.startDate, endsAt: e.endDate ?? e.startDate, orders: 0, tickets: 0, gross: 0, discounts: 0, refunded: 0, commission: 0, gatewayFee: 0, payout: 0 };
    row.orders++; row.tickets += b.quantity; row.gross += b.total * 100; row.discounts += b.discount * 100; row.refunded += b.refundedAmount;
    row.commission += b.platformFee; row.gatewayFee += b.gatewayFee; row.payout += b.payoutAmount;
    byEvent.set(e.id, row);
  }
  return { bookings, totals, refunds, sources, events: [...byEvent.values()].sort((a, b) => b.gross - a.gross) };
}
