import Link from "next/link";
import { AlertTriangle, ChevronDown, IndianRupee, Mail, Percent, Receipt, Undo2 } from "lucide-react";
import { db } from "@/lib/db";
import { formatDateTime, formatINR, formatPaise } from "@/lib/utils";
import { paymentsEnabled } from "@/lib/razorpay";
import { releaseExpiredHolds } from "@/lib/bookings";
import { Empty, PageHeader, StatCard } from "@/components/admin/ui";
import { itemsSummary } from "@/lib/items";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { refundBooking, resendTickets, retryPayout } from "./actions";

const STATUS: Record<string, string> = {
  CONFIRMED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  PENDING: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  NEEDS_REFUND: "border-red-500/40 bg-red-500/15 text-red-300",
  REFUNDED: "border-white/15 bg-white/5 text-slate-300",
  CANCELLED: "border-white/15 bg-white/5 text-slate-400",
  FAILED: "border-white/10 bg-white/5 text-slate-500",
  EXPIRED: "border-white/10 bg-white/5 text-slate-500",
};
const label = (s: string) => s.replace("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
const paise = formatPaise;
const FILTERS = ["ALL", "CONFIRMED", "PENDING", "NEEDS_REFUND", "REFUNDED", "CANCELLED", "FAILED", "EXPIRED"];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await releaseExpiredHolds();
  const { status = "ALL" } = await searchParams;
  // "Refunded" = any booking money went back on: full refunds AND partly refunded bookings
  // (e.g. 1 of 2 tickets cancelled, the booking itself stays Confirmed for the remaining ticket)
  const where =
    status === "REFUNDED" ? { refundedAmount: { gt: 0 } }
    : FILTERS.includes(status) && status !== "ALL" ? { status }
    : {};
  const [orders, paid, needsRefund] = await Promise.all([
    db.booking.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { event: { select: { title: true, id: true } }, ticketType: { select: { name: true } }, items: { include: { ticketType: { select: { name: true } } } } } }),
    db.booking.aggregate({ where: { status: "CONFIRMED" }, _sum: { total: true, platformFee: true, payoutAmount: true } }),
    db.booking.count({ where: { status: "NEEDS_REFUND" } }),
  ]);

  return (
    <>
      <PageHeader title="Orders & payments" subtitle="Every booking, its payment status, your commission and the client's payout." />
      {!paymentsEnabled() && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>Razorpay keys are not set, so paid bookings are <b>simulated</b> in development and <b>blocked</b> in production. Add <code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code> and <code>RAZORPAY_WEBHOOK_SECRET</code> to your <code>.env</code>.</p>
        </div>
      )}
      {needsRefund > 0 && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertTriangle className="size-4 shrink-0" /> {needsRefund} paid order{needsRefund > 1 ? "s" : ""} could not get seats and need a refund.
          <Link href="/business/admin/orders?status=NEEDS_REFUND" className="ml-auto font-semibold underline">Review</Link>
        </div>
      )}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Gross ticket sales" value={formatINR(paid._sum.total ?? 0).replace("Free", "₹0")} icon={IndianRupee} />
        <StatCard label="Your commission" value={paise(paid._sum.platformFee ?? 0)} icon={Percent} hint="Razorpay fee is paid by the client" />
        <StatCard label="Client payouts" value={paise(paid._sum.payoutAmount ?? 0)} icon={Receipt} hint="Held until 2 days after each event" />
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link key={f} href={f === "ALL" ? "/business/admin/orders" : `/business/admin/orders?status=${f}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${status === f ? "border-fuchsia-500/50 bg-fuchsia-500/15 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>
            {f === "ALL" ? "All" : label(f)}
          </Link>
        ))}
      </div>
      {orders.length === 0 ? <Empty>No orders here yet.</Empty> : (
        <div className="space-y-2.5">
          {orders.map((o) => {
            const paid = o.total > 0 && !o.simulated;
            const canRefund = o.status === "CONFIRMED" || o.status === "NEEDS_REFUND";
            return (
              <details key={o.id} className="card group overflow-hidden transition hover:border-white/20 open:border-violet-400/30 [&_summary::-webkit-details-marker]:hidden">
                {/* Collapsed: the essentials */}
                <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500/30 to-pink-500/30 font-semibold text-white">{o.name[0]?.toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-white">{o.name}</p>
                    <p className="truncate text-sm text-slate-400">{o.event.title} · {itemsSummary(o)}</p>
                  </div>
                  <div className="hidden shrink-0 text-right text-xs text-slate-500 md:block">{formatDateTime(o.createdAt)}</div>
                  <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
                    <span className="font-display text-lg font-bold tabular-nums text-white">{formatINR(o.total)}</span>
                    <span className="flex items-center gap-1">
                      <span className={`badge ${STATUS[o.status] ?? STATUS.FAILED}`}>{label(o.status)}</span>
                      {o.status === "CONFIRMED" && o.refundedAmount > 0 && <span className="badge border-amber-500/30 bg-amber-500/10 text-amber-300">Partly refunded</span>}
                      {o.simulated && <span className="badge border-white/10 text-slate-500">Test</span>}
                      {o.comp && <span className="badge border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-200">Comp</span>}
                    </span>
                  </div>
                  <ChevronDown className="size-5 shrink-0 text-slate-500 transition duration-300 group-open:rotate-180" />
                </summary>

                {/* Expanded: everything else */}
                <div className="animate-fade-in grid gap-5 border-t border-white/5 px-5 py-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Customer</p>
                    <p className="text-slate-200">{o.email}</p>
                    {o.phone && <p className="text-slate-200">{o.phone}</p>}
                    {o.status === "CONFIRMED" && (o.ticketsEmailedAt
                      ? <p className="text-xs text-emerald-400">✓ Tickets emailed</p>
                      : <p className="text-xs text-amber-300" title={o.emailError ?? undefined}>{o.emailError ? `Email failed: ${o.emailError}` : "Email pending"}</p>)}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Booking</p>
                    <p className="text-slate-200"><Link href={`/business/admin/events/${o.event.id}`} className="hover:text-white hover:underline">{o.event.title}</Link></p>
                    <p className="text-slate-400">{itemsSummary(o)}</p>
                    {o.couponCode && <p className="text-slate-400">Coupon <b className="text-slate-200">{o.couponCode}</b> (−{formatINR(o.discount)})</p>}
                    <p className="text-xs text-slate-500">Booked {formatDateTime(o.createdAt)}</p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Money split</p>
                    {o.total > 0 ? (
                      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 tabular-nums">
                        <dt className="text-slate-400">You (commission)</dt><dd className="text-right font-semibold text-white">{paise(o.platformFee)}</dd>
                        {o.gatewayFee > 0 && <><dt className="text-slate-400">Razorpay fee</dt><dd className="text-right text-slate-300">{paise(o.gatewayFee)}</dd></>}
                        <dt className="text-slate-400">Client payout</dt><dd className="text-right text-slate-300">{paise(o.payoutAmount)}</dd>
                        {o.refundedAmount > 0 && <><dt className="text-amber-300">Refunded to customer</dt><dd className="text-right text-amber-300">{paise(o.refundedAmount)}</dd></>}
                        <dt className="mt-1 border-t border-white/10 pt-1 font-medium text-slate-300">Customer paid</dt>
                        <dd className="mt-1 border-t border-white/10 pt-1 text-right font-semibold text-white">{paise(o.total * 100)}</dd>
                      </dl>
                    ) : <p className="text-slate-400">{o.comp ? `Complimentary pass${o.compNote ? ` · ${o.compNote}` : ""}` : "Free booking"}</p>}
                    {o.payoutHoldUntil && <p className="text-xs text-slate-500">Client payout held until {formatDateTime(o.payoutHoldUntil)}</p>}
                    {o.transferStatus === "NO_ACCOUNT" && <p className="text-xs text-amber-300">No linked account - pay the client manually</p>}
                    {o.transferStatus === "FAILED" && <form action={retryPayout.bind(null, o.id)}><button className="text-xs text-red-300 underline">Payout failed - retry</button></form>}
                  </div>

                  {(o.rzpPaymentId || o.rzpRefundId) && (
                    <div className="space-y-1 font-mono text-[11px] text-slate-500 sm:col-span-2 lg:col-span-3">
                      {o.rzpPaymentId && <p>Payment: {o.rzpPaymentId}</p>}
                      {o.rzpRefundId && <p>Refund: {o.rzpRefundId}</p>}
                    </div>
                  )}

                  {(o.status === "CONFIRMED" || canRefund) && (
                    <div className="flex flex-wrap gap-2 border-t border-white/5 pt-4 sm:col-span-2 lg:col-span-3">
                      {o.status === "CONFIRMED" && (
                        <form action={resendTickets.bind(null, o.id)}><button className="btn btn-secondary btn-sm"><Mail className="size-3.5" />Email tickets again</button></form>
                      )}
                      {canRefund && (
                        <ConfirmButton className="btn btn-danger btn-sm"
                          message={paid ? `Refund ${formatINR(o.total)} to ${o.name}? Tickets will be cancelled and the client's transfer reversed.` : `Cancel this booking for ${o.name}? Tickets will stop working.`}
                          action={refundBooking.bind(null, o.id)}>
                          <Undo2 className="size-3.5" />{paid ? "Refund whole booking" : "Cancel booking"}
                        </ConfirmButton>
                      )}
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </>
  );
}
