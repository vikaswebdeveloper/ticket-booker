import Link from "next/link";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import type { RefundRow } from "@/lib/refund-feed";
import { formatDateTime, formatPaise } from "@/lib/utils";
import { cn } from "@/lib/utils";

const KIND: Record<RefundRow["kind"], string> = {
  "Ticket cancellation": "border-amber-500/30 bg-amber-500/10 text-amber-300",
  "Full refund": "border-red-500/30 bg-red-500/10 text-red-300",
  "Event cancelled": "border-red-500/30 bg-red-500/10 text-red-300",
};

/** "Recent refunds" card used on the dashboard and the event page. */
export function RefundsList({ rows, showEvent = true, totalPaise, tickets }: { rows: RefundRow[]; showEvent?: boolean; totalPaise?: number; tickets?: number }) {
  return (
    <section className="card animate-fade-up p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-amber-500/10 ring-1 ring-amber-500/20"><RotateCcw className="size-5 text-amber-300" /></span>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Recent refunds</h2>
            <p className="text-sm text-slate-400">Money returned to customers</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {totalPaise !== undefined && (
            <div className="text-right">
              <p className="font-display text-xl font-bold tabular-nums text-amber-300">{formatPaise(totalPaise)}</p>
              {tickets !== undefined && <p className="text-xs text-slate-500">{tickets} ticket{tickets === 1 ? "" : "s"} cancelled in total</p>}
            </div>
          )}
          <Link href="/business/admin/orders?status=REFUNDED" className="btn btn-secondary btn-sm py-2">All refunds<ArrowUpRight className="size-3.5" /></Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-white/10 py-6 text-center text-sm text-slate-500">No refunds yet.</p>
      ) : (
        <ul className="mt-5 space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3.5 transition hover:border-white/15 hover:bg-white/[0.04]">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-500/25 to-red-500/25 font-semibold text-white">{r.name[0]?.toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-white">{r.name}</span>
                  <span className={cn("badge py-0.5", KIND[r.kind])}>{r.kind}</span>
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  {r.tickets} ticket{r.tickets === 1 ? "" : "s"}{showEvent ? ` · ${r.event}` : ""} · {formatDateTime(r.when)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-lg font-bold tabular-nums text-amber-300">- {formatPaise(r.amount)}</p>
                <p className="text-xs text-slate-500">refunded</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
