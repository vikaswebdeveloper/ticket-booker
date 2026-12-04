import Link from "next/link";
import { db } from "@/lib/db";
import { formatDateTime, formatPaise } from "@/lib/utils";
import { Empty, PageHeader } from "@/components/admin/ui";
import { Decide } from "./decide";

const paise = formatPaise;
const TABS = ["PENDING", "APPROVED", "REJECTED"] as const;

export default async function CancellationsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "PENDING" } = await searchParams;
  const tab = (TABS as readonly string[]).includes(status) ? status : "PENDING";
  const [requests, counts] = await Promise.all([
    db.cancelRequest.findMany({
      where: { status: tab },
      orderBy: { createdAt: tab === "PENDING" ? "asc" : "desc" },
      take: 200,
      include: { tickets: { select: { code: true, checkedInAt: true, pricePaise: true, ticketType: { select: { name: true } } } }, booking: { include: { event: { select: { title: true, startDate: true } } } } },
    }),
    db.cancelRequest.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <PageHeader title="Cancellations" subtitle="Customers can request a cancellation until 48 hours before the event. Approving refunds 50% and puts the seats back on sale." />
      <div className="mb-5 flex gap-1.5">
        {TABS.map((t) => (
          <Link key={t} href={`/business/admin/cancellations?status=${t}`}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${tab === t ? "border-fuchsia-500/50 bg-fuchsia-500/15 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>
            {t[0] + t.slice(1).toLowerCase()} · {count(t)}
          </Link>
        ))}
      </div>
      {requests.length === 0 ? <Empty>No {tab.toLowerCase()} requests.</Empty> : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-white">{r.booking.name} <span className="font-normal text-slate-500">· {r.booking.email}</span></p>
                  <p className="text-sm text-slate-400">{r.booking.event.title} · event {formatDateTime(r.booking.event.startDate)}</p>
                  <p className="mt-2 text-sm text-slate-300">
                    {r.tickets.length} ticket{r.tickets.length > 1 ? "s" : ""}:{" "}
                    {r.tickets.map((t) => <span key={t.code} className="mr-2 inline-block font-mono text-xs text-slate-400">{t.code} <span className="font-sans text-slate-500">({t.ticketType.name}, paid {paise(t.pricePaise)})</span></span>)}
                  </p>
                  {r.reason && <p className="mt-2 rounded-lg bg-white/5 px-3 py-2 text-sm italic text-slate-300">“{r.reason}”</p>}
                  <p className="mt-2 text-xs text-slate-500">Requested {formatDateTime(r.createdAt)}{r.decidedAt && ` · decided ${formatDateTime(r.decidedAt)}`}{r.ownerNote && ` · note: ${r.ownerNote}`}{r.booking.simulated && " · test booking"}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Refund (50%)</p>
                  <p className="font-display text-xl font-bold text-white">{paise(r.refundAmount)}</p>
                  {r.rzpRefundId && <p className="font-mono text-[11px] text-slate-500">{r.rzpRefundId}</p>}
                </div>
              </div>
              {r.status === "PENDING" && <div className="mt-4 border-t border-white/5 pt-4"><Decide id={r.id} refund={paise(r.refundAmount)} /></div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
