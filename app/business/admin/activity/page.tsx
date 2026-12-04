import Link from "next/link";
import { AlertTriangle, CheckCircle2, History } from "lucide-react";
import { db } from "@/lib/db";
import { ACTIVITY_GROUPS } from "@/lib/activity";
import { formatDateTime, formatPaise } from "@/lib/utils";
import { Empty, PageHeader } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import { resolveError } from "./actions";

export const dynamic = "force-dynamic";
const PAGE = 100;

/** Activity: who did what and when (money + access actions), and the Errors list. */
export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ tab?: string; group?: string; page?: string; all?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "errors" ? "errors" : "activity";
  const openErrors = await db.errorLog.count({ where: { resolved: false } });
  const tabs = (
    <div className="mb-6 flex gap-2">
      {[["activity", "Activity", History, 0], ["errors", "Errors", AlertTriangle, openErrors]].map(([key, label, Icon, n]) => {
        const I = Icon as typeof History;
        return (
          <Link key={key as string} href={`/business/admin/activity${key === "errors" ? "?tab=errors" : ""}`}
            className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition", tab === key ? "border-fuchsia-500/50 bg-fuchsia-500/15 text-white" : "border-white/10 text-slate-400 hover:text-white")}>
            <I className="size-4" />{label as string}{(n as number) > 0 && <span className="rounded-full bg-red-500/80 px-1.5 text-xs text-snow">{n as number}</span>}
          </Link>
        );
      })}
    </div>
  );

  if (tab === "errors") {
    const showAll = sp.all === "1";
    const errors = await db.errorLog.findMany({ where: showAll ? {} : { resolved: false }, orderBy: { lastAt: "desc" }, take: 200 });
    return (
      <>
        <PageHeader title="Activity" subtitle="Problems the site ran into. You are emailed at most once per problem every 15 minutes." />
        {tabs}
        <div className="mb-3 text-sm"><Link href={`/business/admin/activity?tab=errors${showAll ? "" : "&all=1"}`} className="text-fuchsia-300 hover:text-fuchsia-200">{showAll ? "Show open only" : "Show resolved too"}</Link></div>
        {errors.length === 0 ? (
          <Empty><CheckCircle2 className="mx-auto size-9 text-emerald-400" /><p className="mt-3">No open errors. All good.</p></Empty>
        ) : (
          <ul className="space-y-2">
            {errors.map((e) => (
              <li key={e.id} className={cn("card flex flex-wrap items-start justify-between gap-4 p-4", e.resolved && "opacity-60")}>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2"><span className="badge border-red-500/30 bg-red-500/10 text-red-300">{e.kind}</span><span className="font-medium text-white">{e.message}</span></p>
                  {e.detail && <p className="mt-1.5 break-words text-sm text-slate-400">{e.detail}</p>}
                  <p className="mt-1.5 text-xs text-slate-500">{e.count} time{e.count === 1 ? "" : "s"} · first {formatDateTime(e.firstAt)} · last {formatDateTime(e.lastAt)}</p>
                </div>
                {!e.resolved && <form action={resolveError.bind(null, e.id)}><button className="btn btn-secondary btn-sm"><CheckCircle2 className="size-3.5" />Mark resolved</button></form>}
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  const group = sp.group && Object.hasOwn(ACTIVITY_GROUPS, sp.group) ? sp.group : "";
  const page = Math.max(1, Math.min(100, Number(sp.page) || 1));
  const where = group ? { OR: ACTIVITY_GROUPS[group].prefixes.map((p) => ({ action: { startsWith: p } })) } : {};
  const [rows, total] = await Promise.all([
    db.activityLog.findMany({ where, orderBy: { at: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
    db.activityLog.count({ where }),
  ]);
  const events = new Map((await db.event.findMany({ where: { id: { in: rows.map((r) => r.eventId).filter((x): x is string => !!x) } }, select: { id: true, title: true } })).map((e) => [e.id, e.title]));
  const href = (g: string, p = 1) => `/business/admin/activity?${new URLSearchParams({ ...(g && { group: g }), ...(p > 1 && { page: String(p) }) })}`;

  return (
    <>
      <PageHeader title="Activity" subtitle="Who did what and when: refunds, cancellations, events, coupons, access changes, messages and logins. Kept for 1 year." />
      {tabs}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {[["", "All"], ...Object.entries(ACTIVITY_GROUPS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
          <Link key={k} href={href(k)} className={cn("rounded-full border px-3.5 py-1.5 text-xs font-medium transition", group === k ? "border-fuchsia-500/50 bg-fuchsia-500/15 text-white" : "border-white/10 text-slate-400 hover:text-white")}>{label}</Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <Empty><History className="mx-auto size-9 text-slate-500" /><p className="mt-3">Nothing recorded yet.</p></Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-slate-500"><th className="px-4 py-3 font-medium">When</th><th className="px-4 py-3 font-medium">Who</th><th className="px-4 py-3 font-medium">What</th><th className="px-4 py-3 text-right font-medium">Amount</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-white/5 align-top last:border-0">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-400">{formatDateTime(r.at)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-white">{r.actor}{r.ip && <span className="block text-xs text-slate-500">{r.ip}</span>}</td>
                  <td className="px-4 py-3 text-slate-300">{r.summary}{r.eventId && events.get(r.eventId) && <Link href={`/business/admin/events/${r.eventId}`} className="mt-0.5 block text-xs text-fuchsia-300 hover:text-fuchsia-200">{events.get(r.eventId)}</Link>}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-white">{r.amountPaise ? formatPaise(r.amountPaise) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > PAGE && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-400">
          <span>{(page - 1) * PAGE + 1}-{Math.min(page * PAGE, total)} of {total}</span>
          <span className="flex gap-2">
            {page > 1 && <Link href={href(group, page - 1)} className="btn btn-secondary btn-sm">Newer</Link>}
            {page * PAGE < total && <Link href={href(group, page + 1)} className="btn btn-secondary btn-sm">Older</Link>}
          </span>
        </div>
      )}
    </>
  );
}
