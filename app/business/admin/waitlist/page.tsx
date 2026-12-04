import Link from "next/link";
import { BellRing, ListOrdered, Mail, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Empty, PageHeader } from "@/components/admin/ui";
import { EventPicker } from "@/components/admin/event-picker";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { notifyEntry, removeEntry } from "./actions";

const BADGE: Record<string, string> = {
  WAITING: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  NOTIFIED: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  BOOKED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  REMOVED: "border-white/10 bg-white/5 text-slate-500",
};
const LABEL: Record<string, string> = { WAITING: "Waiting", NOTIFIED: "Emailed", BOOKED: "Booked", REMOVED: "Removed" };

export default async function WaitlistPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const sp = await searchParams;
  const events = await db.event.findMany({ orderBy: { startDate: "asc" }, select: { id: true, title: true, startDate: true, _count: { select: { waitlist: { where: { status: "WAITING" } } } } } });
  if (events.length === 0) return (<><PageHeader title="Waitlist" /><Empty>No events yet.</Empty></>);
  const withWaiting = events.find((e) => e._count.waitlist > 0);
  const eventId = events.some((e) => e.id === sp.event) ? sp.event! : (withWaiting ?? events[events.length - 1]).id;

  const types = await db.ticketType.findMany({
    where: { eventId },
    orderBy: { sortOrder: "asc" },
    include: { waitlist: { where: { status: { not: "REMOVED" } }, orderBy: { createdAt: "asc" } } },
  });
  const total = types.reduce((s, t) => s + t.waitlist.filter((w) => w.status === "WAITING").length, 0);

  return (
    <>
      <PageHeader title="Waitlist" subtitle="People waiting for sold-out tickets. When seats free up, the people at the front are emailed automatically, first come first served." />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <EventPicker events={events.map((e) => ({ id: e.id, title: `${e.title}${e._count.waitlist ? ` (${e._count.waitlist} waiting)` : ""}`, when: formatDate(e.startDate) }))} value={eventId} />
        <span className="text-sm text-slate-400">{total} waiting</span>
      </div>

      {types.every((t) => t.waitlist.length === 0) ? (
        <Empty><ListOrdered className="mx-auto size-9 text-slate-500" /><p className="mt-3">Nobody is on the waitlist for this event.</p></Empty>
      ) : (
        <div className="space-y-6">
          {types.filter((t) => t.waitlist.length > 0).map((t) => {
            const free = t.quantity - t.sold;
            return (
              <section key={t.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">{t.name}</h2>
                    <p className="text-xs text-slate-500">{t.sold} / {t.quantity} sold · {free > 0 ? <span className="text-emerald-300">{free} seat{free > 1 ? "s" : ""} free now</span> : "sold out"}</p>
                  </div>
                  <span className="text-sm text-slate-400">{t.waitlist.filter((w) => w.status === "WAITING").length} waiting</span>
                </div>
                <ol className="divide-y divide-white/5">
                  {t.waitlist.map((w, i) => (
                    <li key={w.id} className="flex flex-wrap items-center gap-4 px-5 py-3">
                      <span className="w-7 text-sm font-semibold tabular-nums text-slate-500">#{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-white">{w.name} <span className="text-sm font-normal text-slate-400">wants {w.quantity}</span></p>
                        <p className="truncate text-xs text-slate-500">{w.email} · {w.phone} · joined {formatDateTime(w.createdAt)}{w.notifiedAt && ` · emailed ${formatDateTime(w.notifiedAt)}`}</p>
                      </div>
                      <span className={`badge ${BADGE[w.status]}`}>{LABEL[w.status]}</span>
                      {(w.status === "WAITING" || w.status === "NOTIFIED") && (
                        <div className="flex gap-1">
                          <form action={notifyEntry.bind(null, w.id)}><button className="btn btn-ghost btn-sm" title="Send the 'tickets available' email now"><Mail className="size-3.5" />{w.status === "NOTIFIED" ? "Email again" : "Email now"}</button></form>
                          <ConfirmButton className="btn btn-ghost btn-sm hover:text-red-300" message={`Remove ${w.name} from the waitlist?`} action={removeEntry.bind(null, w.id)}><Trash2 className="size-3.5" /></ConfirmButton>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
          <p className="flex items-center gap-2 text-xs text-slate-500"><BellRing className="size-3.5" />Tip: raising a ticket type&apos;s quantity in <Link href={`/business/admin/events/${eventId}`} className="underline">the event template</Link> also emails the people at the front of the list.</p>
        </div>
      )}
    </>
  );
}
