import { BadgePercent, Power, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { formatDateTime, formatINR } from "@/lib/utils";
import { Empty, PageHeader, Progress } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { CouponForm } from "./coupon-form";
import { deleteCoupon, toggleCoupon } from "./actions";

export default async function CouponsPage() {
  const [coupons, events, savings] = await Promise.all([
    db.coupon.findMany({ orderBy: { createdAt: "desc" }, include: { event: { select: { title: true } } } }),
    db.event.findMany({ orderBy: { startDate: "asc" }, select: { id: true, title: true } }),
    // coupon performance: confirmed orders, tickets, sales after discount and the discount given
    db.booking.groupBy({ by: ["couponId"], where: { couponId: { not: null }, status: "CONFIRMED" }, _count: { _all: true }, _sum: { discount: true, total: true, quantity: true } }),
  ]);
  const now = new Date();
  const state = (c: (typeof coupons)[number]) =>
    !c.active ? ["Off", "border-white/10 bg-white/5 text-slate-400"]
      : c.endsAt && c.endsAt < now ? ["Expired", "border-white/10 bg-white/5 text-slate-400"]
      : c.startsAt && c.startsAt > now ? ["Scheduled", "border-sky-500/30 bg-sky-500/10 text-sky-300"]
      : c.maxUses !== null && c.usedCount >= c.maxUses ? ["Used up", "border-amber-500/30 bg-amber-500/10 text-amber-300"]
      : ["Active", "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"];

  return (
    <>
      <PageHeader title="Coupons" subtitle="Discount codes customers enter at checkout. The discount comes off the ticket price; your commission is on what they actually pay." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {coupons.length === 0 && <Empty><BadgePercent className="mx-auto size-9 text-slate-500" /><p className="mt-3">No coupons yet. Create your first one →</p></Empty>}
          {coupons.map((c) => {
            const [label, cls] = state(c);
            const perf = savings.find((s) => s.couponId === c.id);
            const saved = perf?._sum.discount ?? 0;
            return (
              <div key={c.id} className={`card card-hover p-5 ${c.active ? "" : "opacity-60"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2"><span className="rounded-lg bg-fuchsia-500/15 px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-fuchsia-200">{c.code}</span>
                      <span className="font-display text-lg font-bold text-white">{c.type === "FLAT" ? `${formatINR(c.value)} off` : `${c.value}% off`}</span></p>
                    <p className="mt-2 text-xs text-slate-500">
                      {c.event ? c.event.title : "All events"}
                      {c.minTickets > 1 && ` · min ${c.minTickets} tickets`}
                      {c.startsAt && ` · from ${formatDateTime(c.startsAt)}`}
                      {c.endsAt && ` · until ${formatDateTime(c.endsAt)}`}
                    </p>
                    {perf && (
                      <p className="mt-1.5 text-xs text-slate-400">
                        <b className="text-white">{perf._count._all}</b> order{perf._count._all === 1 ? "" : "s"} · {perf._sum.quantity ?? 0} tickets · <b className="text-emerald-300">{formatINR(perf._sum.total ?? 0)}</b> sales · customers saved {formatINR(saved)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${cls}`}>{label}</span>
                    <form action={toggleCoupon.bind(null, c.id)}><button className="btn btn-ghost btn-sm"><Power className="size-3.5" />{c.active ? "Turn off" : "Turn on"}</button></form>
                    {c.usedCount === 0 && (
                      <ConfirmButton className="btn btn-ghost btn-sm hover:text-red-300" message={`Delete coupon ${c.code}?`} action={deleteCoupon.bind(null, c.id)}><Trash2 className="size-3.5" /></ConfirmButton>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 text-xs text-slate-400">
                  <span className="shrink-0 tabular-nums">Used {c.usedCount}{c.maxUses !== null ? ` / ${c.maxUses}` : " times"}</span>
                  {c.maxUses !== null && <Progress value={c.usedCount} max={c.maxUses} />}
                </div>
              </div>
            );
          })}
        </div>
        <div className="lg:sticky lg:top-8 lg:self-start"><CouponForm events={events} /></div>
      </div>
    </>
  );
}
