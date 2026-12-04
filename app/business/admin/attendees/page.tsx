import Link from "next/link";
import { Download, ScanLine, Search, Users } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Empty, PageHeader } from "@/components/admin/ui";
import { EventPicker } from "@/components/admin/event-picker";
import { toggleCheckIn } from "../events/actions";
import { CompPasses } from "./comp-form";

const FILTERS = [["all", "All"], ["in", "Checked in"], ["out", "Not arrived"], ["review", "Cancel requested"], ["cancelled", "Cancelled"]] as const;

export default async function AttendeesPage({ searchParams }: { searchParams: Promise<{ event?: string; q?: string; filter?: string }> }) {
  const sp = await searchParams;
  const events = await db.event.findMany({ orderBy: { startDate: "asc" }, select: { id: true, title: true, startDate: true } });
  if (events.length === 0) return (<><PageHeader title="Attendees" /><Empty>No events yet.</Empty></>);

  // default: the next upcoming event, otherwise the most recent one
  const upcoming = [...events].filter((e) => e.startDate >= new Date()).sort((a, b) => +a.startDate - +b.startDate)[0];
  const eventId = events.some((e) => e.id === sp.event) ? sp.event! : (upcoming ?? events[events.length - 1]).id;
  const q = (sp.q ?? "").slice(0, 100);
  const filter = FILTERS.some(([k]) => k === sp.filter) ? sp.filter! : "all";

  const base = { eventId, booking: { status: { in: ["CONFIRMED", "REFUNDED", "CANCELLED"] } } };
  const filterWhere =
    filter === "in" ? { checkedInAt: { not: null }, cancelledAt: null } :
    filter === "out" ? { checkedInAt: null, cancelledAt: null } :
    filter === "review" ? { cancelledAt: null, cancelRequest: { status: "PENDING" } } :
    filter === "cancelled" ? { cancelledAt: { not: null } } : {};
  const searchWhere = q ? { OR: [{ code: { contains: q.toUpperCase() } }, { booking: { name: { contains: q } } }, { booking: { email: { contains: q.toLowerCase() } } }, { booking: { phone: { contains: q } } }] } : {};

  const [tickets, total, inCount, cancelled, review] = await Promise.all([
    db.ticket.findMany({ where: { ...base, ...filterWhere, ...searchWhere }, orderBy: { createdAt: "desc" }, take: 500, include: { booking: true, ticketType: true, cancelRequest: { select: { status: true } } } }),
    db.ticket.count({ where: { ...base, cancelledAt: null } }),
    db.ticket.count({ where: { ...base, cancelledAt: null, checkedInAt: { not: null } } }),
    db.ticket.count({ where: { ...base, cancelledAt: { not: null } } }),
    db.ticket.count({ where: { ...base, cancelledAt: null, cancelRequest: { status: "PENDING" } } }),
  ]);
  const ev = await db.event.findUnique({ where: { id: eventId }, include: { ticketTypes: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true } } } });
  const compTypes = ev && ev.status !== "CANCELLED" && (ev.endDate ?? ev.startDate) >= new Date() ? ev.ticketTypes : [];
  const counts: Record<string, number> = { all: total + cancelled, in: inCount, out: total - inCount, review, cancelled };
  const href = (f: string) => `/business/admin/attendees?event=${eventId}&filter=${f}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <>
      <PageHeader
        title="Attendees"
        subtitle="Pick an event to see everyone who booked, who has arrived, and who cancelled."
        actions={<>
          {compTypes.length > 0 && <CompPasses eventId={eventId} types={compTypes} />}
          <a href={`/business/admin/events/${eventId}/attendees/export`} className="btn btn-secondary"><Download className="size-4" />Export CSV</a>
          <Link href={`/business/admin/scan?event=${eventId}`} className="btn btn-primary"><ScanLine className="size-4" />Scan tickets</Link>
        </>}
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <EventPicker events={events.map((e) => ({ id: e.id, title: e.title, when: formatDate(e.startDate) }))} value={eventId} />
        <form className="relative min-w-60 flex-1">
          <input type="hidden" name="event" value={eventId} />
          <input type="hidden" name="filter" value={filter} />
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <input name="q" defaultValue={q} maxLength={100} className="input pl-10" placeholder="Search name, email, phone or ticket code…" />
        </form>
      </div>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {FILTERS.map(([k, label]) => (
          <Link key={k} href={href(k)} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${filter === k ? "border-fuchsia-500/50 bg-fuchsia-500/15 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>
            {label} · {counts[k]}
          </Link>
        ))}
      </div>

      {tickets.length === 0 ? (
        <Empty><Users className="mx-auto size-9 text-slate-500" /><p className="mt-3">{q ? "No attendees match your search." : "No tickets in this list yet."}</p></Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
              <tr><th className="px-5 py-3.5">Attendee</th><th className="px-5 py-3.5">Ticket</th><th className="px-5 py-3.5">Code</th><th className="px-5 py-3.5">Booked</th><th className="px-5 py-3.5">Status</th><th className="px-5 py-3.5" /></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3"><p className="font-medium text-white">{t.booking.name}</p><p className="text-xs text-slate-500">{t.booking.email}{t.booking.phone && ` · ${t.booking.phone}`}</p></td>
                  <td className="px-5 py-3 text-slate-300">{t.ticketType.name}{t.booking.comp && <span className="badge ml-2 border-fuchsia-500/30 bg-fuchsia-500/10 py-0.5 text-fuchsia-200" title={t.booking.compNote ?? undefined}>Comp</span>}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-300">{t.code}</td>
                  <td className="px-5 py-3 text-xs text-slate-400">{formatDateTime(t.createdAt)}</td>
                  <td className="px-5 py-3">
                    {t.cancelledAt ? <span className="badge border-red-500/30 bg-red-500/10 text-red-300">Cancelled</span>
                      : t.checkedInAt ? <span className="badge border-emerald-500/30 bg-emerald-500/10 text-emerald-300">In · {formatDateTime(t.checkedInAt).split(", ").pop()}{t.checkedInBy && ` · ${t.checkedInBy}`}</span>
                      : t.cancelRequest?.status === "PENDING" ? <Link href="/business/admin/cancellations" className="badge border-amber-500/30 bg-amber-500/10 text-amber-300">Cancel requested</Link>
                      : <span className="badge border-white/10 bg-white/5 text-slate-400">Not arrived</span>}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {!t.cancelledAt && (
                      <form action={toggleCheckIn.bind(null, t.id)}><button className="btn btn-ghost btn-sm">{t.checkedInAt ? "Undo" : "Check in"}</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
