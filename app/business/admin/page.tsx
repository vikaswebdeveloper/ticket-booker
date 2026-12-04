import Link from "next/link";
import { CalendarDays, IndianRupee, Plus, RotateCcw, ScanLine, Ticket, TicketX, UserCheck, ArrowLeft, ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatDateTime, formatINR, formatPaise } from "@/lib/utils";
import { dailySales, SERIES, SERIES_REST, topWithOther } from "@/lib/stats";
import { Empty, PageHeader, Progress, StatCard, StatusBadge } from "@/components/admin/ui";
import { BarList, Donut, SalesAreaChart } from "@/components/admin/charts";
import { EventPicker } from "@/components/admin/event-picker";
import { itemsSummary } from "@/lib/items";
import { recentRefunds } from "@/lib/refund-feed";
import { RefundsList } from "@/components/admin/refunds-list";

const rupees = (paise: number) => formatPaise(paise);

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const sp = await searchParams;
  const events = await db.event.findMany({ orderBy: { startDate: "asc" }, include: { client: true, ticketTypes: { orderBy: { sortOrder: "asc" } } } });
  const selected = events.find((e) => e.id === sp.event) ?? null;
  // Every query below uses the same scope → the whole page is either "all events" or one event
  const ev = selected ? { eventId: selected.id } : {};
  const since = new Date(Date.now() - 30 * 86400000);

  const [ticketsSold, checkedIn, money, recent, recentBookings, revenueByEvent, pendingCancels] = await Promise.all([
    db.ticket.count({ where: { ...ev, cancelledAt: null, booking: { status: "CONFIRMED", comp: false } } }),
    db.ticket.count({ where: { ...ev, cancelledAt: null, checkedInAt: { not: null } } }),
    db.booking.aggregate({ where: { ...ev, status: { in: ["CONFIRMED", "REFUNDED"] } }, _sum: { total: true, refundedAmount: true, platformFee: true } }),
    db.booking.findMany({ where: { ...ev, status: "CONFIRMED" }, orderBy: { createdAt: "desc" }, take: 6, include: { event: true, ticketType: true, items: { include: { ticketType: true } } } }),
    db.booking.findMany({ where: { ...ev, status: { in: ["CONFIRMED", "REFUNDED"] }, createdAt: { gte: since } }, select: { createdAt: true, quantity: true, total: true } }),
    db.booking.groupBy({ by: ["eventId"], where: { status: { in: ["CONFIRMED", "REFUNDED"] } }, _sum: { total: true, refundedAmount: true } }),
    db.cancelRequest.count({ where: { status: "PENDING", ...(selected && { booking: { eventId: selected.id } }) } }),
  ]);
  const [compCount, cancelledTickets, refundRows] = await Promise.all([
    db.ticket.count({ where: { ...ev, cancelledAt: null, booking: { status: "CONFIRMED", comp: true } } }),
    db.ticket.count({ where: { ...ev, cancelledAt: { not: null } } }),
    recentRefunds({ eventId: selected?.id, take: 6 }),
  ]);
  const netSalesPaise = (money._sum.total ?? 0) * 100 - (money._sum.refundedAmount ?? 0);
  const scopeLabel = selected ? selected.title : "All events";

  // Charts change meaning with the scope: across events vs. inside one event
  const breakdown = selected
    ? topWithOther(selected.ticketTypes, (t) => t.sold, (t) => t.name)
    : topWithOther(events.map((e) => ({ t: e.title, s: e.ticketTypes.reduce((a, x) => a + x.sold, 0) })).filter((e) => e.s > 0), (e) => e.s, (e) => e.t);
  const bars = selected
    ? selected.ticketTypes.map((t) => ({ label: t.name, value: t.sold, max: t.quantity, sub: `/ ${t.quantity}` }))
    : revenueByEvent
        .map((r) => ({ label: events.find((e) => e.id === r.eventId)?.title ?? "Deleted event", value: Math.round(((r._sum.total ?? 0) * 100 - (r._sum.refundedAmount ?? 0)) / 100) }))
        .filter((r) => r.value > 0).sort((a, b) => b.value - a.value).slice(0, 6);
  const upcoming = events.filter((e) => e.startDate >= new Date()).slice(0, 4);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={selected ? `Showing one event · ${formatDate(selected.startDate)}` : "Showing totals across all events"}
        actions={<>
          <Link href={`/business/admin/scan${selected ? `?event=${selected.id}` : ""}`} className="btn btn-secondary"><ScanLine className="size-4" />Scan tickets</Link>
          <Link href="/business/admin/events/new" className="btn btn-primary"><Plus className="size-4" />New event</Link>
        </>}
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <EventPicker label="Showing" allowAll value={selected?.id ?? ""} events={[...events].reverse().map((e) => ({ id: e.id, title: e.title, when: formatDate(e.startDate) }))} />
        {selected && <Link href="/business/admin" className="group inline-flex items-center gap-1.5 text-sm text-fuchsia-300 hover:text-fuchsia-200"><ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" />Back to all events</Link>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {selected
          ? <StatCard label="Status" value={selected.status === "PUBLISHED" ? "Live" : "Draft"} icon={CalendarDays} hint={`${selected.ticketTypes.reduce((a, t) => a + t.quantity, 0)} seats total`} />
          : <StatCard label="Events" value={events.length} icon={CalendarDays} hint={`${events.filter((e) => e.status === "PUBLISHED").length} published`} />}
        <StatCard label="Tickets sold" value={ticketsSold.toLocaleString("en-IN")} icon={Ticket} hint={compCount ? `+ ${compCount} complimentary pass${compCount > 1 ? "es" : ""}` : scopeLabel} />
        <StatCard label="Checked in" value={checkedIn.toLocaleString("en-IN")} icon={UserCheck} hint={ticketsSold ? `${Math.round((checkedIn / ticketsSold) * 100)}% attendance` : scopeLabel} />
        <StatCard label="Ticket sales (net)" value={rupees(netSalesPaise)} icon={IndianRupee} hint={`${rupees(money._sum.platformFee ?? 0)} your commission`} />
        <StatCard label="Refunded" value={rupees(money._sum.refundedAmount ?? 0)} icon={RotateCcw} hint={`${cancelledTickets.toLocaleString("en-IN")} ticket${cancelledTickets === 1 ? "" : "s"} cancelled`} />
      </div>

      {pendingCancels > 0 && (
        <Link href="/business/admin/cancellations" className="mt-4 flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 transition hover:bg-amber-500/15">
          <TicketX className="size-4" /> {pendingCancels} cancellation request{pendingCancels > 1 ? "s" : ""} waiting for your decision <span className="ml-auto inline-flex items-center gap-1 font-semibold">Review<ArrowRight className="size-4" /></span>
        </Link>
      )}

      <section className="card animate-fade-up mt-6 p-5 sm:p-6">
        <SalesAreaChart data={dailySales(recentBookings, 30)} />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card animate-fade-up p-5 sm:p-6">
          <h2 className="mb-5 font-display text-lg font-semibold text-white">{selected ? "Sold by ticket type" : "Tickets by event"}</h2>
          <Donut segments={breakdown} centerLabel="tickets sold" />
        </section>
        <section className="card animate-fade-up p-5 sm:p-6">
          <h2 className="mb-5 font-display text-lg font-semibold text-white">Check-in status</h2>
          <Donut centerLabel="tickets" segments={[
            { label: "Checked in", value: checkedIn, color: SERIES[2] },
            { label: "Not arrived yet", value: Math.max(0, ticketsSold + compCount - checkedIn), color: SERIES_REST },
            { label: "Cancelled / refunded", value: cancelledTickets, color: SERIES[1] },
          ]} />
        </section>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card animate-fade-up p-5 sm:p-6">
          <h2 className="mb-5 font-display text-lg font-semibold text-white">{selected ? "Capacity by ticket type" : "Net sales by event"}</h2>
          <BarList rows={bars} format={selected ? "number" : "inr"} emptyText="No sales yet." />
        </section>

        <section className="card animate-fade-up p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-white">Recent bookings</h2>
          <div className="mt-3 divide-y divide-white/5">
            {recent.length === 0 && <p className="py-2 text-sm text-slate-500">No bookings yet.</p>}
            {recent.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{b.name} <span className="text-slate-500">· {itemsSummary(b)}</span></p>
                  <p className="truncate text-xs text-slate-400">{selected ? "" : `${b.event.title} · `}{formatDateTime(b.createdAt)}</p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-white">{formatINR(b.total)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6"><RefundsList rows={refundRows} showEvent={!selected} totalPaise={money._sum.refundedAmount ?? 0} tickets={cancelledTickets} /></div>

      {!selected && (
        <section className="card animate-fade-up mt-6 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Upcoming events</h2>
            <Link href="/business/admin/events" className="text-sm text-fuchsia-300 hover:text-fuchsia-200">View all</Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {upcoming.length === 0 && <p className="text-sm text-slate-500">No upcoming events.</p>}
            {upcoming.map((e) => {
              const sold = e.ticketTypes.reduce((s, t) => s + t.sold, 0);
              const cap = e.ticketTypes.reduce((s, t) => s + t.quantity, 0);
              return (
                <Link key={e.id} href={`/business/admin?event=${e.id}`} className="block rounded-xl border border-white/5 p-3.5 transition hover:border-white/15 hover:bg-white/[0.03]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{e.title}</p>
                      <p className="text-xs text-slate-400">{e.client.company || e.client.name} · {formatDate(e.startDate)}</p>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                  <div className="mt-2.5 flex items-center gap-3"><Progress value={sold} max={cap} /><span className="shrink-0 text-xs tabular-nums text-slate-400">{sold}/{cap}</span></div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {events.length === 0 && (
        <div className="mt-6"><Empty>No events yet. <Link href="/business/admin/events/new" className="group inline-flex items-center gap-1 text-fuchsia-300">Create your first event<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></Link></Empty></div>
      )}
    </>
  );
}
