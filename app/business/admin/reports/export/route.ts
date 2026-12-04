import { getOwner } from "@/lib/session";
import { sourceLabel } from "@/lib/sources";
import { reportData } from "@/lib/reports";
import { itemsSummary } from "@/lib/items";
import { csvResponse, toCsv } from "@/lib/csv";

const rs = (paise: number) => (paise / 100).toFixed(2);

export async function GET(req: Request) {
  if (!(await getOwner())) return new Response("Unauthorized", { status: 401 });
  const p = new URL(req.url).searchParams;
  const type = p.get("type");
  const from = p.get("from") ?? undefined, to = p.get("to") ?? undefined, eventId = p.get("event") || undefined;
  const d = await reportData(from, to, eventId);
  const range = from || to ? `${from || "start"}_to_${to || "today"}` : "all-time";

  if (type === "orders") {
    return csvResponse(toCsv([
      ["Booked at", "Booking ID", "Status", "Event", "Client", "Customer", "Email", "Phone", "Tickets", "Qty", "Subtotal", "Coupon", "Discount", "Customer paid", "Refunded", "Your commission", "Razorpay fee", "Client payout", "Payout held until", "Razorpay payment ID", "Razorpay refund ID", "Source", "Test booking"],
      ...d.bookings.map((b) => [
        b.createdAt.toISOString(), b.id, b.status, b.event.title, b.event.client.company || b.event.client.name, b.name, b.email, b.phone ?? "",
        itemsSummary(b), b.quantity, b.subtotal.toFixed(2), b.couponCode ?? "", b.discount.toFixed(2), b.total.toFixed(2), rs(b.refundedAmount),
        rs(b.platformFee), rs(b.gatewayFee), rs(b.payoutAmount), b.payoutHoldUntil?.toISOString() ?? "", b.rzpPaymentId ?? "", b.rzpRefundId ?? "", sourceLabel(b.source), b.simulated ? "yes" : "",
      ]),
    ]), `orders_${range}.csv`);
  }
  if (type === "refunds") {
    return csvResponse(toCsv([
      ["Refunded at", "Type", "Booking ID", "Customer", "Email", "Event", "Tickets", "Amount", "Razorpay refund ID"],
      ...d.refunds.map((r) => [r.date.toISOString(), r.kind, r.bookingId, r.name, r.email, r.event, r.tickets, rs(r.amount), r.refundId]),
    ]), `refunds_${range}.csv`);
  }
  if (type === "payouts") {
    return csvResponse(toCsv([
      ["Event", "Event date", "Client", "Razorpay linked account", "Orders", "Tickets", "Customers paid", "Discounts", "Refunded", "Your commission", "Razorpay fees", "Client payout", "Payout released after"],
      ...d.events.map((e) => [e.event, e.date.toISOString().slice(0, 10), e.client, e.account, e.orders, e.tickets, rs(e.gross), rs(e.discounts), rs(e.refunded), rs(e.commission), rs(e.gatewayFee), rs(e.payout), new Date(+e.endsAt + 2 * 86400000).toISOString().slice(0, 10)]),
    ]), `payouts_${range}.csv`);
  }
  return new Response("Unknown report", { status: 400 });
}
