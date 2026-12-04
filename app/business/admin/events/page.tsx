import Link from "next/link";
import { Eye, Pencil, Plus, Users, ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Empty, PageHeader, Progress, StatusBadge } from "@/components/admin/ui";

export default async function EventsAdmin() {
  const events = await db.event.findMany({ orderBy: { startDate: "desc" }, include: { client: true, ticketTypes: true } });
  return (
    <>
      <PageHeader title="Events" subtitle={`${events.length} event${events.length === 1 ? "" : "s"}`}
        actions={<Link href="/business/admin/events/new" className="btn btn-primary"><Plus className="size-4" />New event</Link>} />
      {events.length === 0 ? (
        <Empty>No events yet. <Link href="/business/admin/events/new" className="group inline-flex items-center gap-1 text-fuchsia-300">Create one<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></Link></Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
              <tr><th className="px-5 py-4">Event</th><th className="px-5 py-4">Client</th><th className="px-5 py-4">Date</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Sold</th><th className="px-5 py-4 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {events.map((e) => {
                const sold = e.ticketTypes.reduce((s, t) => s + t.sold, 0);
                const cap = e.ticketTypes.reduce((s, t) => s + t.quantity, 0);
                return (
                  <tr key={e.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-4"><Link href={`/business/admin/events/${e.id}`} className="font-semibold text-white hover:text-fuchsia-200">{e.title}</Link><p className="text-xs text-slate-500">/e/{e.slug}</p></td>
                    <td className="px-5 py-4 text-slate-300">{e.client.company || e.client.name}</td>
                    <td className="px-5 py-4 text-slate-300">{formatDate(e.startDate)}</td>
                    <td className="px-5 py-4"><StatusBadge status={e.status} /></td>
                    <td className="w-40 px-5 py-4"><p className="mb-1.5 text-xs text-slate-400">{sold} / {cap}</p><Progress value={sold} max={cap} /></td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <Link href={`/e/${e.slug}`} className="btn btn-ghost btn-sm"><Eye className="size-3.5" />View</Link>
                        <Link href={`/business/admin/attendees?event=${e.id}`} className="btn btn-ghost btn-sm"><Users className="size-3.5" />Attendees</Link>
                        <Link href={`/business/admin/events/${e.id}`} className="btn btn-secondary btn-sm"><Pencil className="size-3.5" />Edit</Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
