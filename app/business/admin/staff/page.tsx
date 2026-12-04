import { ChevronDown, Power, ScanLine, ShieldCheck, Trash2, UserCog } from "lucide-react";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { Empty, PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { CreateStaffForm, ResetPasswordForm, StaffEventsForm } from "./staff-forms";
import { deleteStaff, toggleStaff } from "./actions";

export default async function StaffPage() {
  const [staff, events] = await Promise.all([
    db.scannerUser.findMany({ orderBy: { createdAt: "desc" }, include: { events: { select: { id: true, title: true } } } }),
    db.event.findMany({ orderBy: { startDate: "asc" }, select: { id: true, title: true } }),
  ]);
  const scans = await db.ticket.groupBy({ by: ["checkedInBy"], where: { checkedInBy: { not: null } }, _count: true });
  const scanCount = (name: string) => scans.find((s) => s.checkedInBy === name)?._count ?? 0;

  return (
    <>
      <PageHeader title="Scanner staff" subtitle="Give gate staff a user ID & password. They can only use the ticket scanner - nothing else." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {staff.length === 0 && (
            <Empty>
              <ScanLine className="mx-auto size-10 text-slate-500" />
              <p className="mt-3">No scanner accounts yet. Create one for each gate or volunteer →</p>
            </Empty>
          )}
          {staff.map((u) => (
            <div key={u.id} className={`card card-hover p-5 ${u.active ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 font-semibold text-snow">{u.name[0].toUpperCase()}</span>
                  <div>
                    <p className="font-semibold text-white">{u.name} <span className="font-mono text-sm font-normal text-slate-400">@{u.username}</span></p>
                    <p className="text-xs text-slate-500">
                      {u.allEvents ? "All events" : `${u.events.length} event${u.events.length === 1 ? "" : "s"}: ${u.events.map((e) => e.title).join(", ")}`}
                      {" · "}{scanCount(u.name)} check-ins
                      {" · "}{u.lastLoginAt ? `last login ${formatDateTime(u.lastLoginAt)}` : "never logged in"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${u.active ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-white/10 bg-white/5 text-slate-400"}`}>
                    <ShieldCheck className="size-3.5" />{u.active ? "Active" : "Disabled"}
                  </span>
                  <form action={toggleStaff.bind(null, u.id)}>
                    <button className="btn btn-ghost btn-sm" title={u.active ? "Disable" : "Enable"}><Power className="size-3.5" />{u.active ? "Disable" : "Enable"}</button>
                  </form>
                  <ConfirmButton className="btn btn-ghost btn-sm hover:text-red-300" message={`Delete scanner account "${u.username}"?`} action={deleteStaff.bind(null, u.id)}>
                    <Trash2 className="size-3.5" />
                  </ConfirmButton>
                </div>
              </div>
              <details className="group mt-3 border-t border-white/5 pt-3 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center gap-1.5 text-sm text-slate-400 hover:text-white">
                  <UserCog className="size-4" />Manage events & password<ChevronDown className="size-4 transition group-open:rotate-180" />
                </summary>
                <div className="animate-fade-up mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div><p className="mb-2 text-sm font-medium text-white">Assigned events</p><StaffEventsForm id={u.id} events={events} allEvents={u.allEvents} eventIds={u.events.map((e) => e.id)} /></div>
                  <div><p className="mb-2 text-sm font-medium text-white">Reset password</p><ResetPasswordForm id={u.id} /></div>
                </div>
              </details>
            </div>
          ))}
        </div>
        <div className="lg:sticky lg:top-8 lg:self-start"><CreateStaffForm events={events} /></div>
      </div>
    </>
  );
}
