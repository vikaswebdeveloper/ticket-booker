import Link from "next/link";
import { CalendarDays, IndianRupee, Ticket, UserCheck, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { getClientSession } from "@/lib/session";
import { formatDate, formatDateTime, formatINR, formatPaise } from "@/lib/utils";
import { dailySales, SERIES, SERIES_REST, topWithOther } from "@/lib/stats";
import { itemsSummary } from "@/lib/items";
import { Empty, PageHeader, Progress, StatCard, StatusBadge } from "@/components/admin/ui";
import { BarList, Donut, SalesAreaChart } from "@/components/admin/charts";
import { EventPicker } from "@/components/admin/event-picker";

export default async function PortalHome({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const client = (await getClientSession())!;
  const sp = await searchParams;
  const events = await db.event.findMany({ where: { clientId: client.id }, orderBy: { startDate: "asc" }, include: { ticketTypes: { orderBy: { sortOrder: "asc" } } } });
  if (events.length === 0) return (<><PageHeader title={`Welcome, ${client.company || client.name}`} /><Empty>Your events will appear here once they&apos;re set up.</Empty></>);

  const selected = events.find((e) => e.id === sp.event) ?? null;
  // every query is limited to THIS client's events
  const scope = selected ? { eventId: selected.id } : { event: { clientId: client.id } };
  const since = new Date(Date.now() - 30 * 86400000);
  const [sold, checkedIn, money, recent, chart] = await Promise.all([
    db.ticket.count({ where: { ...scope, cancelledAt: null, booking: { status: "CONFIRMED", comp: false } } }),
    db.ticket.count({ where: { ...scope, cancelledAt: null, checkedInAt: { not: null } } }),
    db.booking.aggregate({ where: { ...scope, status: { in: ["CONFIRMED", "REFUNDED"] } }, _sum: { total: true, refundedAmount: true, platformFee: true, gatewayFee: true, payoutAmount: true } }),
    db.booking.findMany({ where: { ...scope, status: "CONFIRMED" }, orderBy: { createdAt: "desc" }, take: 8, include: { event: { select: { title: true } }, ticketType: true, items: { include: { ticketType: true } } } }),
    db.booking.findMany({ where: { ...scope, status: { in: ["CONFIRMED", "REFUNDED"] }, createdAt: { gte: since } }, select: { createdAt: true, quantity: true, total: true } }),
  ]);
  const gross = (money._sum.total ?? 0) * 100;
  const refunded = money._sum.refundedAmount ?? 0;
  const types = selected ? selected.ticketTypes : events.flatMap((e) => e.ticketTypes);

  return (
    <>
      <PageHeader title={`Welcome, ${client.company || client.name}`} subtitle={selected ? `Showing one event · ${formatDate(selected.startDate)}` : "Live overview of all your events (read-only)"} />
      <div className="mb-6"><EventPicker label="Showing" allowAll value={selected?.id ?? ""} events={events.map((e) => ({ id: e.id, title: e.title, when: formatDate(e.startDate) }))} /></div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tickets sold" value={sold.toLocaleString("en-IN")} icon={Ticket} hint={`${types.reduce((s, t) => s + t.quantity, 0)} seats in total`} />
        <StatCard label="Checked in" value={checkedIn.toLocaleString("en-IN")} icon={UserCheck} hint={sold ? `${Math.round((checkedIn / sold) * 100)}% attendance` : undefined} />
        <StatCard label="Ticket sales (net)" value={formatPaise(gross - refunded)} icon={IndianRupee} hint={refunded ? `${formatPaise(refunded)} refunded` : "No refunds"} />
        <StatCard label="Your payout" value={formatPaise(money._sum.payoutAmount ?? 0)} icon={Wallet} hint="After commission & Razorpay fee" />
      </div>

      <section className="card animate-fade-up mt-6 p-5 sm:p-6"><SalesAreaChart data={dailySales(chart, 30)} /></section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-white">Sold by ticket type</h2>
          <Donut size={140} thickness={16} centerLabel="sold" segments={topWithOther(types, (t) => t.sold, (t) => t.name)} />
        </section>
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-white">Check-in</h2>
          <Donut size={140} thickness={16} centerLabel="tickets" segments={[{ label: "Checked in", value: checkedIn, color: SERIES[2] }, { label: "Not arrived", value: Math.max(0, sold - checkedIn), color: SERIES_REST }]} />
        </section>
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-white">Money breakdown</h2>
          <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-sm tabular-nums">
            <dt className="text-slate-400">Customers paid</dt><dd className="text-right text-slate-200">{formatPaise(gross)}</dd>
            <dt className="text-slate-400">Refunded</dt><dd className="text-right text-slate-200">− {formatPaise(refunded)}</dd>
            <dt className="text-slate-400">Platform commission</dt><dd className="text-right text-slate-200">− {formatPaise(money._sum.platformFee ?? 0)}</dd>
            <dt className="text-slate-400">Razorpay fee</dt><dd className="text-right text-slate-200">− {formatPaise(money._sum.gatewayFee ?? 0)}</dd>
            <dt className="mt-1 border-t border-white/10 pt-1.5 font-semibold text-white">Your payout</dt><dd className="mt-1 border-t border-white/10 pt-1.5 text-right font-semibold text-white">{formatPaise(money._sum.payoutAmount ?? 0)}</dd>
          </dl>
          {client.feeDuePaise > 0 && (
            <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-200">Razorpay fees owed from a cancelled event: <b>{formatPaise(client.feeDuePaise)}</b>. This is deducted automatically from your next payouts.</p>
          )}
          <p className="mt-3 text-xs text-slate-500">Payouts are released to your bank by Razorpay 2 days after each event ends.</p>
        </section>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-white">Recent bookings</h2>
          <div className="mt-3 divide-y divide-white/5">
            {recent.length === 0 && <p className="py-2 text-sm text-slate-500">No bookings yet.</p>}
            {recent.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0"><p className="truncate text-sm font-medium text-white">{b.name} <span className="text-slate-500">· {itemsSummary(b)}</span></p><p className="truncate text-xs text-slate-400">{selected ? "" : `${b.event.title} · `}{formatDateTime(b.createdAt)}</p></div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-white">{formatINR(b.total)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-white">{selected ? "Capacity by ticket type" : "Your events"}</h2>
          {selected ? (
            <div className="mt-4"><BarList rows={selected.ticketTypes.map((t) => ({ label: t.name, value: t.sold, max: t.quantity, sub: `/ ${t.quantity}` }))} /></div>
          ) : (
            <div className="mt-4 space-y-3">
              {events.map((e) => {
                const s = e.ticketTypes.reduce((a, t) => a + t.sold, 0), cap = e.ticketTypes.reduce((a, t) => a + t.quantity, 0);
                return (
                  <Link key={e.id} href={`/business/portal?event=${e.id}`} className="block rounded-xl border border-white/5 p-3.5 transition hover:border-white/15 hover:bg-white/[0.03]">
                    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-semibold text-white">{e.title}</p><p className="text-xs text-slate-400">{formatDate(e.startDate)}</p></div><StatusBadge status={e.status} /></div>
                    <div className="mt-2.5 flex items-center gap-3"><Progress value={s} max={cap} /><span className="shrink-0 text-xs tabular-nums text-slate-400">{s}/{cap}</span></div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
      <p className="mt-6 flex items-center gap-1.5 text-xs text-slate-500"><CalendarDays className="size-3.5" />Need changes to an event? Contact the event team - this portal is view-only.</p>
    </>
  );
}
