import { Share2 } from "lucide-react";
import type { SourceRow } from "@/lib/source-stats";
import { formatINR } from "@/lib/utils";

/** "Sales by source" card: which links/sites brought bookings (from ?ref= / utm_source or the referring site). */
export function SourceSales({ rows, title = "Sales by source" }: { rows: SourceRow[]; title?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.revenue || r.orders));
  return (
    <section className="card animate-fade-up p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-display font-semibold text-white"><Share2 className="size-4 text-fuchsia-300" />{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No bookings yet. Share tracked links to see which ones sell.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-slate-500"><th className="pb-2 font-medium">Source</th><th className="pb-2 text-right font-medium">Orders</th><th className="pb-2 text-right font-medium">Tickets</th><th className="pb-2 text-right font-medium">Sales</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.source ?? "direct"} className="border-t border-white/5">
                  <td className="py-2.5 pr-3">
                    <span className="font-medium text-white">{r.label}</span>
                    <span className="mt-1.5 block h-1.5 rounded-full bg-white/5"><span className="block h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" style={{ width: `${Math.max(4, ((r.revenue || r.orders) / max) * 100)}%` }} /></span>
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-slate-300">{r.orders}</td>
                  <td className="py-2.5 text-right tabular-nums text-slate-300">{r.tickets}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums text-white">{formatINR(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
