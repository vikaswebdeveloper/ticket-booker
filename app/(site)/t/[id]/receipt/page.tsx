import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatDateTime, formatINR, formatPaise } from "@/lib/utils";
import { PrintButton } from "../print-button";

export const metadata: Metadata = { title: "Receipt", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/**
 * Printable booking receipt (Download PDF = the browser's Save as PDF). A payment receipt, not a GST tax invoice.
 * Colours are fixed hex values so it looks like paper in both themes and prints cleanly.
 */
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await db.booking.findUnique({
    where: { id },
    include: { event: { include: { client: { select: { name: true, company: true } } } }, ticketType: true, items: { include: { ticketType: true } } },
  });
  // only bookings that were actually completed get a receipt
  if (!b || !["CONFIRMED", "REFUNDED", "CANCELLED"].includes(b.status) || (b.status !== "CONFIRMED" && !b.paidAt)) notFound();

  const lines = b.items.length
    ? b.items.map((i) => ({ name: i.ticketType.name, qty: i.quantity, unit: i.unitPrice }))
    : [{ name: b.ticketType?.name ?? "Ticket", qty: b.quantity, unit: b.quantity ? b.subtotal / b.quantity : 0 }];
  const paid = b.total > 0;
  const kind = b.comp ? "Complimentary pass" : paid ? "Payment receipt" : "Booking confirmation";
  const method = b.comp ? "Complimentary - no payment" : !paid ? "Free booking - no payment" : b.simulated ? "Test payment (no money charged)" : "Online payment via Razorpay";
  const row = "flex justify-between gap-6 py-1.5";

  return (
    <section className="container-x max-w-3xl pb-16 pt-28 print:max-w-none print:p-0">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/t/${b.id}`} className="group inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white"><ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" />Back to tickets</Link>
        <PrintButton label="Download PDF" />
      </div>

      <article className="rounded-2xl bg-[#ffffff] p-6 text-[#0f0d1a] shadow-2xl shadow-black/30 sm:p-10 print:rounded-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e6e4ef] pb-6">
          <div>
            <p className="font-display text-2xl font-bold">{site.name}</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#5b6275]">{site.legal.entityName}<br />{site.legal.registeredAddress}{site.legal.gstin ? <><br />GSTIN: {site.legal.gstin}</> : null}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a21caf]">{kind}</p>
            <p className="mt-2 text-sm text-[#5b6275]">Date: <b className="text-[#0f0d1a]">{formatDateTime(b.paidAt ?? b.createdAt)}</b></p>
            {b.status !== "CONFIRMED" && <p className="mt-1 inline-block rounded-md bg-[#fee2e2] px-2 py-0.5 text-xs font-semibold text-[#b91c1c]">{b.status === "REFUNDED" ? "Refunded" : "Cancelled"}</p>}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 border-b border-[#e6e4ef] py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a90a2]">Billed to</p>
            <p className="mt-1.5 font-semibold">{b.name}</p>
            <p className="text-sm text-[#5b6275]">{b.email}{b.phone ? <><br />{b.phone}</> : null}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a90a2]">Event</p>
            <p className="mt-1.5 font-semibold">{b.event.title}</p>
            <p className="text-sm text-[#5b6275]">{formatDateTime(b.event.startDate)} IST<br />{b.event.venue}, {b.event.city}<br />Organiser: {b.event.client.company || b.event.client.name}</p>
          </div>
        </div>

        <p className="pt-6 text-xs font-semibold uppercase tracking-wider text-[#8a90a2]">Booking ID</p>
        <p className="mt-1 break-all font-mono text-sm">{b.id}</p>

        <table className="mt-6 w-full text-sm">
          <thead><tr className="border-b border-[#e6e4ef] text-left text-xs uppercase tracking-wider text-[#8a90a2]"><th className="pb-2 font-semibold">Ticket</th><th className="pb-2 text-right font-semibold">Qty</th><th className="pb-2 text-right font-semibold">Price</th><th className="pb-2 text-right font-semibold">Amount</th></tr></thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.name} className="border-b border-[#f0eff6]"><td className="py-2.5">{l.name}</td><td className="py-2.5 text-right tabular-nums">{l.qty}</td><td className="py-2.5 text-right tabular-nums">{formatINR(l.unit)}</td><td className="py-2.5 text-right tabular-nums">{formatINR(l.unit * l.qty)}</td></tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto mt-4 max-w-xs text-sm">
          <p className={row}><span className="text-[#5b6275]">Subtotal</span><span className="tabular-nums">{formatINR(b.subtotal)}</span></p>
          {b.discount > 0 && <p className={row}><span className="text-[#5b6275]">Coupon {b.couponCode}</span><span className="tabular-nums">- {formatINR(b.discount)}</span></p>}
          <p className={`${row} border-t border-[#e6e4ef] pt-2.5 text-base font-bold`}><span>{paid ? "Total paid" : "Total"}</span><span className="tabular-nums">{formatINR(b.total)}</span></p>
          {b.refundedAmount > 0 && (
            <>
              <p className={row}><span className="text-[#5b6275]">Refunded</span><span className="tabular-nums">- {formatPaise(b.refundedAmount)}</span></p>
              <p className={`${row} font-semibold`}><span>Net paid</span><span className="tabular-nums">{formatPaise(b.total * 100 - b.refundedAmount)}</span></p>
            </>
          )}
        </div>

        <div className="mt-6 rounded-xl bg-[#f6f5fb] p-4 text-sm">
          <p><span className="text-[#5b6275]">Payment method:</span> <b>{method}</b></p>
          {b.rzpPaymentId && <p className="mt-1"><span className="text-[#5b6275]">Payment ID:</span> <span className="font-mono">{b.rzpPaymentId}</span></p>}
        </div>

        <footer className="mt-8 border-t border-[#e6e4ef] pt-4 text-xs leading-relaxed text-[#8a90a2]">
          This is a payment receipt for your records, not a tax invoice. Questions? {site.legal.supportEmail} · {site.phone}
        </footer>
      </article>
    </section>
  );
}
