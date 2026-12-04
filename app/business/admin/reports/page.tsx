import Link from "next/link";
import { Download, FileSpreadsheet, IndianRupee, Percent, Receipt, RotateCcw, Ticket, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { reportData } from "@/lib/reports";
import { formatDate, formatPaise } from "@/lib/utils";
import { Empty, PageHeader, StatCard } from "@/components/admin/ui";
import { ReportFilters } from "./report-filters";
import { SourceSales } from "@/components/admin/source-sales";
import { sourceLabel } from "@/lib/sources";

const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d); // YYYY-MM-DD in IST

function presets() {
  const now = new Date();
  const [y, m] = ymd(now).split("-").map(Number);
  const first = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, "0")}-01`;
  const lastOf = (yy: number, mm: number) => ymd(new Date(Date.UTC(yy, mm, 0, 12)));
  const pm = m === 1 ? [y - 1, 12] : [y, m - 1];
  return [
    { label: "This month", from: first(y, m), to: ymd(now) },
    { label: "Last month", from: first(pm[0], pm[1]), to: lastOf(pm[0], pm[1]) },
    { label: "Last 30 days", from: ymd(new Date(+now - 29 * 86400000)), to: ymd(now) },
    { label: "This year", from: `${y}-01-01`, to: ymd(now) },
    { label: "All time", from: "", to: "" },
  ];
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; event?: string }> }) {
  const sp = await searchParams;
  const ps = presets();
  const from = sp.from ?? ps[0].from, to = sp.to ?? ps[0].to;
  const events = await db.event.findMany({ orderBy: { startDate: "asc" }, select: { id: true, title: true, startDate: true } });
  const eventId = events.some((e) => e.id === sp.event) ? sp.event! : "";
  const d = await reportData(from || undefined, to || undefined, eventId || undefined);
  const qs = (extra: Record<string, string>) => new URLSearchParams({ from, to, ...(eventId && { event: eventId }), ...extra }).toString();
  const t = d.totals;

  return (
    <>
      <PageHeader title="Reports" subtitle="Sales, refunds and payouts for any period. Downloads open in Excel." />

      <div className="card mb-6 space-y-4 p-5">
        <div className="flex flex-wrap gap-1.5">
          {ps.map((p) => {
            const on = p.from === from && p.to === to;
            return (
              <Link key={p.label} href={`/business/admin/reports?${new URLSearchParams({ from: p.from, to: p.to, ...(eventId && { event: eventId }) })}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${on ? "border-fuchsia-500/50 bg-fuchsia-500/15 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>{p.label}</Link>
            );
          })}
        </div>
        <ReportFilters from={from} to={to} eventId={eventId} events={events.map((e) => ({ value: e.id, label: e.title, hint: formatDate(e.startDate) }))} />
        <p className="text-xs text-slate-500">{from || to ? `Bookings made ${from ? `from ${formatDate(new Date(`${from}T00:00:00+05:30`))}` : ""} ${to ? `to ${formatDate(new Date(`${to}T12:00:00+05:30`))}` : ""}` : "All bookings ever"} (IST){eventId ? ` · ${events.find((e) => e.id === eventId)?.title}` : ""}.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Customers paid" value={formatPaise(t.gross)} icon={IndianRupee} hint={`${t.orders} orders · ${t.tickets} tickets`} />
        <StatCard label="Refunded" value={formatPaise(t.refunded)} icon={RotateCcw} hint={t.discounts ? `${formatPaise(t.discounts)} given as coupon discounts` : "No coupon discounts"} />
        <StatCard label="Your commission" value={formatPaise(t.commission)} icon={Percent} hint={`Razorpay fees ${formatPaise(t.gatewayFee)} (paid by clients)`} />
        <StatCard label="Client payouts" value={formatPaise(t.payout)} icon={Wallet} hint={`Net sales ${formatPaise(t.gross - t.refunded)}`} />
      </div>

      <section className="card mt-6 p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><FileSpreadsheet className="size-5 text-fuchsia-300" />Download</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { type: "orders", icon: Receipt, title: "Orders", text: `${d.bookings.length} bookings with full money split, coupons, payment IDs` },
            { type: "refunds", icon: RotateCcw, title: "Refunds", text: `${d.refunds.length} refunds (ticket cancellations and full refunds)` },
            { type: "payouts", icon: Wallet, title: "Payouts by event", text: `${d.events.length} events: commission, fees and what each client gets` },
          ].map(({ type, icon: Icon, title, text }) => (
            <a key={type} href={`/business/admin/reports/export?${qs({ type })}`} className="card card-hover group flex items-start gap-3 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/5 ring-1 ring-white/10"><Icon className="size-5 text-violet-300" /></span>
              <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 font-semibold text-white">{title}<Download className="size-3.5 text-slate-500 transition group-hover:translate-y-0.5 group-hover:text-white" /></span><span className="text-xs text-slate-400">{text}</span></span>
            </a>
          ))}
        </div>
      </section>
      <div className="mt-6"><SourceSales title="Sales by source (this period)" rows={d.sources.map((r) => ({ ...r, label: sourceLabel(r.source) }))} /></div>

      <section className="card mt-6 overflow-x-auto">
        <div className="px-5 pt-5"><h2 className="font-display text-lg font-semibold text-white">By event</h2></div>
        {d.events.length === 0 ? <div className="p-5"><Empty>No paid bookings in this period.</Empty></div> : (
          <table className="mt-3 w-full min-w-[860px] text-left text-sm tabular-nums">
            <thead className="border-y border-white/10 text-xs uppercase tracking-wider text-slate-500">
              <tr><th className="px-5 py-3">Event</th><th className="px-3 py-3 text-right">Tickets</th><th className="px-3 py-3 text-right">Customers paid</th><th className="px-3 py-3 text-right">Refunded</th><th className="px-3 py-3 text-right">Commission</th><th className="px-3 py-3 text-right">Razorpay fee</th><th className="px-5 py-3 text-right">Client payout</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {d.events.map((e) => (
                <tr key={e.event} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3"><p className="font-medium text-white">{e.event}</p><p className="text-xs text-slate-500">{e.client} · {formatDate(e.date)}</p></td>
                  <td className="px-3 py-3 text-right text-slate-300">{e.tickets}</td>
                  <td className="px-3 py-3 text-right text-slate-200">{formatPaise(e.gross)}</td>
                  <td className="px-3 py-3 text-right text-slate-400">{formatPaise(e.refunded)}</td>
                  <td className="px-3 py-3 text-right font-semibold text-white">{formatPaise(e.commission)}</td>
                  <td className="px-3 py-3 text-right text-slate-400">{formatPaise(e.gatewayFee)}</td>
                  <td className="px-5 py-3 text-right text-slate-200">{formatPaise(e.payout)}</td>
                </tr>
              ))}
              <tr className="bg-white/[0.02] font-semibold">
                <td className="px-5 py-3 text-white">Total</td><td className="px-3 py-3 text-right text-white">{t.tickets}</td><td className="px-3 py-3 text-right text-white">{formatPaise(t.gross)}</td>
                <td className="px-3 py-3 text-right text-white">{formatPaise(t.refunded)}</td><td className="px-3 py-3 text-right text-white">{formatPaise(t.commission)}</td>
                <td className="px-3 py-3 text-right text-white">{formatPaise(t.gatewayFee)}</td><td className="px-5 py-3 text-right text-white">{formatPaise(t.payout)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </section>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500"><Ticket className="size-3.5" />Totals count confirmed and refunded bookings; the Orders download also lists unpaid/expired attempts with their status.</p>
    </>
  );
}
