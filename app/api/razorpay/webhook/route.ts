import { NextResponse, after } from "next/server";
import { sendTicketsEmail } from "@/lib/email";
import { db } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { confirmPaidBooking, createPayoutTransfer } from "@/lib/bookings";

/**
 * Razorpay → your server. Configure in Razorpay Dashboard → Webhooks:
 *   URL: https://YOUR-DOMAIN/api/razorpay/webhook   Events: payment.captured, order.paid, refund.processed
 * Confirms bookings even if the customer closed the browser right after paying.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 100_000) return NextResponse.json({ ok: false }, { status: 413 });
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") || "")) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  let evt: { event?: string; payload?: Record<string, { entity?: Record<string, unknown> }> };
  try { evt = JSON.parse(raw); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  const payment = evt.payload?.payment?.entity as { id?: string; order_id?: string; amount?: number } | undefined;
  const refund = evt.payload?.refund?.entity as { id?: string; payment_id?: string } | undefined;

  if ((evt.event === "payment.captured" || evt.event === "order.paid") && payment?.order_id && payment.id) {
    const b = await db.booking.findUnique({ where: { rzpOrderId: payment.order_id } });
    if (b && payment.amount === b.total * 100) {
      const done = await confirmPaidBooking(b.id, payment.id);
      if (done?.status === "CONFIRMED") {
        await createPayoutTransfer(b.id);
        after(() => sendTicketsEmail(b.id));
      }
    }
  }
  if (evt.event === "refund.processed" && refund?.payment_id) {
    // full refunds are already recorded by the dashboard action; NEEDS_REFUND bookings refunded from the Razorpay dashboard get marked here
    await db.booking.updateMany({ where: { rzpPaymentId: refund.payment_id, status: "NEEDS_REFUND" }, data: { status: "REFUNDED", rzpRefundId: refund.id } });
  }
  return NextResponse.json({ ok: true });
}
