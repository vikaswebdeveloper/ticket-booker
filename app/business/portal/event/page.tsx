import Link from "next/link";
import { CalendarDays, Clock, ExternalLink, FileText, Images, ListChecks, MapPin, MessageCircleQuestion, MessageSquarePlus, Mic2, ShieldAlert, Sparkles, Ticket } from "lucide-react";
import { db } from "@/lib/db";
import { getClientSession } from "@/lib/session";
import { formatDate, formatDateTime, formatINR, formatTime } from "@/lib/utils";
import { eventExtras, AMENITIES } from "@/lib/event-extras";
import { Empty, PageHeader, StatusBadge } from "@/components/admin/ui";
import { EventPicker } from "@/components/admin/event-picker";
import { AmenityIcon } from "@/components/site/amenity-icon";
import { CopyText } from "@/components/copy-text";
import { ChangeRequestForm } from "./change-form";

function Block({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-white"><Icon className="size-5 text-fuchsia-300" />{title}</h2>
      {children}
    </section>
  );
}
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <><dt className="text-slate-500">{k}</dt><dd className="text-slate-200">{v || <span className="text-slate-500">-</span>}</dd></>
);

export default async function PortalEventDetails({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const client = (await getClientSession())!;
  const sp = await searchParams;
  const events = await db.event.findMany({ where: { clientId: client.id }, orderBy: { startDate: "asc" }, select: { id: true, title: true, startDate: true } });
  if (events.length === 0) return (<><PageHeader title="Event details" /><Empty>No events yet.</Empty></>);
  const upcoming = [...events].filter((e) => e.startDate >= new Date()).sort((a, b) => +a.startDate - +b.startDate)[0];
  const eventId = events.some((e) => e.id === sp.event) ? sp.event! : (upcoming ?? events[events.length - 1]).id;
  const e = (await db.event.findFirst({ where: { id: eventId, clientId: client.id }, include: { ticketTypes: { orderBy: { sortOrder: "asc" } } } }))!;
  const x = eventExtras(e);
  const requests = await db.contactMessage.findMany({ where: { kind: "CHANGE_REQUEST", clientId: client.id, eventId }, orderBy: { createdAt: "desc" }, take: 10 });
  const live = e.status === "PUBLISHED" || e.status === "CANCELLED";

  return (
    <>
      <PageHeader title="Event details" subtitle="Everything set up for your event (view-only). Need a change? Send a request at the bottom." />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <EventPicker events={events.map((ev) => ({ id: ev.id, title: ev.title, when: formatDate(ev.startDate) }))} value={eventId} />
        <StatusBadge status={e.status} />
        {live && <Link href={`/e/${e.slug}`} target="_blank" className="btn btn-secondary btn-sm py-2"><ExternalLink className="size-3.5" />Open public page</Link>}
        {live && <CopyText text={`/e/${e.slug}`} label="Copy link" />}
      </div>

      <div className="card mb-6 overflow-hidden">
        {e.bannerUrl
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={e.bannerUrl} alt="" className="aspect-[16/6] w-full object-cover" />
          : <div className="aspect-[16/6] w-full bg-gradient-to-br from-violet-700 via-fuchsia-700 to-pink-600" />}
        <div className="p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-fuchsia-300">{e.category}</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">{e.title}</h2>
          {e.tagline && <p className="mt-1 text-slate-300">{e.tagline}</p>}
          {e.status === "CANCELLED" && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Cancelled{e.cancelledAt ? ` on ${formatDateTime(e.cancelledAt)}` : ""}{e.cancelReason ? ` · ${e.cancelReason}` : ""}. All buyers were refunded.</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Block icon={CalendarDays} title="Date & venue">
          <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
            <Row k="Starts" v={`${formatDateTime(e.startDate)} IST`} />
            <Row k="Ends" v={e.endDate ? `${formatDateTime(e.endDate)} IST` : null} />
            <Row k="Gates open" v={e.gatesOpen} />
            <Row k="Venue" v={e.venue} />
            <Row k="Address" v={[e.address, e.city].filter(Boolean).join(", ")} />
          </dl>
        </Block>
        <Block icon={Clock} title="Event info">
          <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
            <Row k="Age limit" v={e.ageLimit} />
            <Row k="Language" v={e.language} />
            <Row k="Dress code" v={e.dressCode} />
            <Row k="Contact email" v={e.contactEmail} />
            <Row k="Contact phone" v={e.contactPhone} />
          </dl>
        </Block>
      </div>

      <div className="mt-6 space-y-6">
        <Block icon={Ticket} title="Tickets">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
                <tr><th className="py-2 pr-3">Ticket</th><th className="px-3 py-2 text-right">Price</th><th className="px-3 py-2 text-right">Seats</th><th className="px-3 py-2 text-right">Sold</th><th className="px-3 py-2 text-right">Left</th><th className="py-2 pl-3">Sale window (IST)</th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {e.ticketTypes.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 pr-3"><p className="font-medium text-white">{t.name}</p>{t.description && <p className="text-xs text-slate-500">{t.description}</p>}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">{formatINR(t.price)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-300">{t.quantity}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-300">{t.sold}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-300">{Math.max(0, t.quantity - t.sold)}</td>
                    <td className="py-2.5 pl-3 text-xs text-slate-400">{t.salesStart || t.salesEnd ? `${t.salesStart ? `from ${formatDateTime(t.salesStart)}` : "now"} ${t.salesEnd ? `until ${formatDateTime(t.salesEnd)}` : ""}` : "Always on sale"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Block>

        <Block icon={FileText} title="Description"><p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">{e.description}</p></Block>

        {x.amenities.length > 0 && (
          <Block icon={Sparkles} title="Highlights & amenities">
            <div className="flex flex-wrap gap-2">{x.amenities.map((a) => <span key={a} className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-slate-300"><AmenityIcon k={a} className="size-4 text-violet-300" />{AMENITIES.find((m) => m.key === a)?.label ?? a}</span>)}</div>
          </Block>
        )}
        {x.schedule.length > 0 && (
          <Block icon={ListChecks} title="Schedule">
            <ol className="space-y-2 text-sm">{x.schedule.map((s, i) => <li key={i} className="flex gap-4"><span className="w-20 shrink-0 font-semibold text-fuchsia-300">{s.time}</span><span><span className="text-white">{s.title}</span>{s.description && <span className="block text-slate-400">{s.description}</span>}</span></li>)}</ol>
          </Block>
        )}
        {x.lineup.length > 0 && (
          <Block icon={Mic2} title="Line-up & speakers">
            <div className="flex flex-wrap gap-3">{x.lineup.map((p, i) => <span key={i} className="rounded-xl border border-white/10 px-3 py-2 text-sm"><span className="text-white">{p.name}</span>{p.role && <span className="text-slate-400"> · {p.role}</span>}</span>)}</div>
          </Block>
        )}
        {x.gallery.length > 0 && (
          <Block icon={Images} title={`Gallery (${x.gallery.length})`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{x.gallery.map((src, i) => <img key={i} src={src} alt="" loading="lazy" className="aspect-square w-full rounded-lg object-cover" />)}</div>
          </Block>
        )}
        {x.faqs.length > 0 && (
          <Block icon={MessageCircleQuestion} title="FAQs">
            <dl className="space-y-3 text-sm">{x.faqs.map((f, i) => <div key={i}><dt className="font-medium text-white">{f.q}</dt><dd className="whitespace-pre-line text-slate-400">{f.a}</dd></div>)}</dl>
          </Block>
        )}
        {(e.refundPolicy || e.terms) && (
          <Block icon={ShieldAlert} title="Policies">
            {e.refundPolicy && <><p className="text-sm font-medium text-white">Refund & cancellation</p><p className="mb-3 whitespace-pre-line text-sm text-slate-400">{e.refundPolicy}</p></>}
            {e.terms && <><p className="text-sm font-medium text-white">Entry rules & terms</p><p className="whitespace-pre-line text-sm text-slate-400">{e.terms}</p></>}
          </Block>
        )}
        <Block icon={MapPin} title="Location"><p className="text-sm text-slate-300">{[e.venue, e.address, e.city].filter(Boolean).join(", ")}</p></Block>

        <Block icon={MessageSquarePlus} title="Request a change">
          <p className="mb-3 text-sm text-slate-400">Tell the event team what to update (time, prices, tickets, description, photos...). They&apos;ll make the change for you.</p>
          <ChangeRequestForm eventId={e.id} />
          {requests.length > 0 && (
            <div className="mt-5 space-y-2 border-t border-white/5 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Your requests</p>
              {requests.map((r) => (
                <div key={r.id} className="rounded-xl border border-white/10 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500"><span>{formatDateTime(r.createdAt)}</span><span className={r.read ? "text-emerald-300" : "text-amber-300"}>{r.read ? "Seen by the team" : "Sent"}</span></div>
                  <p className="mt-1 whitespace-pre-line text-slate-300">{r.message.replace(/^Change request for ".*?":\n\n/, "")}</p>
                </div>
              ))}
            </div>
          )}
        </Block>
      </div>
      <p className="mt-6 text-xs text-slate-500">Times are shown in IST · {formatTime(e.startDate)} start.</p>
    </>
  );
}
