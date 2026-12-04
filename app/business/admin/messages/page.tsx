import { Building2, Mail, Phone, ArrowUpRight } from "lucide-react";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";
import { Empty, PageHeader } from "@/components/admin/ui";

async function markRead(id: string) {
  "use server";
  if (!(await getOwner())) return;
  await db.contactMessage.update({ where: { id }, data: { read: true } });
  revalidatePath("/business/admin", "layout");
}

export default async function MessagesPage() {
  const messages = await db.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  const evIds = [...new Set(messages.map((m) => m.eventId).filter(Boolean))] as string[];
  const evTitles = new Map((await db.event.findMany({ where: { id: { in: evIds } }, select: { id: true, title: true } })).map((e) => [e.id, e.title]));
  return (
    <>
      <PageHeader title="Enquiries" subtitle="Messages from the contact page and change requests from clients" />
      {messages.length === 0 ? <Empty>No enquiries yet.</Empty> : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div key={m.id} className={`card p-6 ${m.read ? "opacity-70" : "border-fuchsia-500/30"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 font-semibold text-white">
                    {!m.read && <span className="size-2 rounded-full bg-fuchsia-500" />}{m.name}
                    {m.kind === "CHANGE_REQUEST" && <span className="badge border-sky-500/30 bg-sky-500/10 py-0.5 text-sky-300">Change request</span>}
                    {m.eventId && evTitles.has(m.eventId) && <a href={`/business/admin/events/${m.eventId}`} className="inline-flex items-center gap-0.5 text-xs font-normal text-fuchsia-300 hover:underline">{evTitles.get(m.eventId)}<ArrowUpRight className="size-3.5" /></a>}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                    <a href={`mailto:${m.email}`} className="flex items-center gap-1 hover:text-white"><Mail className="size-3" />{m.email}</a>
                    {m.phone && <span className="flex items-center gap-1"><Phone className="size-3" />{m.phone}</span>}
                    {m.company && <span className="flex items-center gap-1"><Building2 className="size-3" />{m.company}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">{formatDateTime(m.createdAt)}</span>
                  {!m.read && <form action={markRead.bind(null, m.id)}><button className="btn btn-secondary btn-sm">Mark read</button></form>}
                </div>
              </div>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
