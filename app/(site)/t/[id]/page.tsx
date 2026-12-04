import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { Receipt, CalendarDays, CheckCircle2, MapPin, PartyPopper } from "lucide-react";
import { db } from "@/lib/db";
import { formatDateTime, formatINR } from "@/lib/utils";
import { PrintButton } from "./print-button";
import { CancelForm } from "./cancel-form";
import { CopyText } from "@/components/copy-text";
import { CANCEL_WINDOW_HOURS } from "@/lib/bookings";
import { itemsSummary } from "@/lib/items";

export const metadata: Metadata = { title: "Your tickets", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function TicketsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const booking = await db.booking.findUnique({
    where: { id },
    include: { event: true, ticketType: true, items: { include: { ticketType: true } }, tickets: { orderBy: { createdAt: "asc" }, include: { ticketType: true, cancelRequest: { select: { status: true } } } } },
  });
  if (!booking) notFound();
  if (booking.status !== "CONFIRMED") {
    const msg: Record<string, [string, string]> = {
      PENDING: ["Waiting for payment", "We haven't received your payment yet. If you paid, this page updates within a minute - refresh shortly."],
      NEEDS_REFUND: ["Refund in progress", "Your payment was received but the tickets sold out while you were paying. You will be refunded in full."],
      REFUNDED: ["Booking refunded", "This booking was refunded. The tickets are no longer valid."],
      CANCELLED: ["Booking cancelled", "This booking was cancelled. The tickets are no longer valid."],
    };
    const [title, text] = msg[booking.status] ?? ["Booking not completed", "This booking was not completed and no tickets were issued."];
    return (
      <section className="container-x max-w-xl pb-24 pt-36 text-center">
        <h1 className="font-display text-3xl font-bold text-white">{title}</h1>
        <p className="mt-3 text-slate-400">{text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {booking.paidAt && ["REFUNDED", "CANCELLED"].includes(booking.status) && <Link href={`/t/${booking.id}/receipt`} className="btn btn-secondary"><Receipt className="size-4" />Receipt</Link>}
          <Link href={`/e/${booking.event.slug}`} className="btn btn-secondary">Back to event</Link>
        </div>
      </section>
    );
  }

  const qrs = await Promise.all(
    booking.tickets.map((t) => QRCode.toDataURL(t.code, { width: 480, margin: 1, errorCorrectionLevel: "M" })),
  );
  const { event } = booking;
  const deadline = new Date(event.startDate.getTime() - CANCEL_WINDOW_HOURS * 3600 * 1000);
  const cancellable = booking.tickets.filter((t) => !t.cancelledAt && !t.checkedInAt && !t.cancelRequestId);
  const canCancel = deadline > new Date() && cancellable.length > 0;

  return (
    <section className="container-x max-w-4xl pb-16 pt-32">
      <div className="no-print text-center">
        <span className="animate-pop animate-pulse-ring mx-auto grid size-16 place-items-center rounded-full bg-emerald-500/15"><PartyPopper className="size-8 text-emerald-400" /></span>
        <h1 className="mt-5 font-display text-4xl font-bold text-white">You&apos;re going, {booking.name.split(" ")[0]}!</h1>
        <p className="mt-3 text-slate-400">
          Show {booking.quantity > 1 ? "these QR codes" : "this QR code"} at the entrance. Bookmark this page or save a PDF copy.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <PrintButton />
          <Link href={`/t/${booking.id}/receipt`} className="btn btn-secondary"><Receipt className="size-4" />Receipt</Link>
          <Link href={`/e/${event.slug}`} className="btn btn-ghost">Back to event</Link>
        </div>
        <p className="mt-4 text-sm text-slate-500">
          Booking ID: <span className="font-mono text-slate-300">{booking.id}</span> <CopyText text={booking.id} /> · {itemsSummary(booking)} · {booking.comp ? "Complimentary pass" : `Total paid: ${formatINR(booking.total)}`}{booking.couponCode ? ` (coupon ${booking.couponCode})` : ""}
        </p>
      </div>

      <div className="mt-12 space-y-6">
        {booking.tickets.map((t, i) => (
          <div key={t.id} className="print-ticket card animate-fade-up overflow-hidden md:flex" style={{ animationDelay: `${200 + i * 150}ms` }}>
            <div className="flex-1 bg-gradient-to-br from-violet-700/50 via-fuchsia-700/30 to-transparent p-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-fuchsia-200">{event.category} · Ticket {i + 1} of {booking.quantity}</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">{event.title}</h2>
              <div className="mt-5 space-y-2 text-sm text-slate-200">
                <p className="flex items-center gap-2"><CalendarDays className="size-4" />{formatDateTime(event.startDate)}</p>
                <p className="flex items-center gap-2"><MapPin className="size-4" />{event.venue}, {event.city}</p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-xs text-slate-400">Attendee</p><p className="font-semibold text-white">{booking.name}</p></div>
                <div><p className="text-xs text-slate-400">Ticket type</p><p className="font-semibold text-white">{t.ticketType.name}</p></div>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-white/15 p-7 md:border-l-2 md:border-t-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrs[i]} alt={`QR code ${t.code}`} className={`size-44 rounded-xl bg-snow p-2 ${t.cancelledAt ? "opacity-20 grayscale" : ""}`} />
              <p className="font-mono text-sm tracking-wider text-white">{t.code}</p>
              {t.checkedInAt && (
                <span className="badge border-emerald-500/30 bg-emerald-500/10 text-emerald-300"><CheckCircle2 className="size-3.5" />Checked in</span>
              )}
              {t.cancelledAt && <span className="badge border-red-500/30 bg-red-500/10 text-red-300">Cancelled · refunded 50%</span>}
              {!t.cancelledAt && t.cancelRequest?.status === "PENDING" && <span className="badge border-amber-500/30 bg-amber-500/10 text-amber-300">Cancellation under review</span>}
            </div>
          </div>
        ))}
      </div>
      {canCancel && (
        <div className="mt-10">
          <CancelForm
            bookingId={booking.id}
            tickets={cancellable.map((t) => ({ id: t.id, code: t.code, type: t.ticketType.name, pricePaise: t.pricePaise }))}
            deadline={formatDateTime(deadline)}
          />
        </div>
      )}
    </section>
  );
}
