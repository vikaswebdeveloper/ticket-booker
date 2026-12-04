import Link from "next/link";
import { BadgeCheck, ChevronDown, KeyRound, Mail, Phone, Plus, Trash2, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { Empty, PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ClientForm, PayoutForm, PortalForm } from "./client-form";
import { formatDateTime } from "@/lib/utils";
import { deleteClient, settleFeeDue } from "./actions";
import { formatPaise } from "@/lib/utils";

export default async function ClientsPage() {
  const clients = await db.client.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { events: true } } } });
  return (
    <>
      <PageHeader title="Clients" subtitle="Organizers you create events for" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {clients.length === 0 && <Empty>No clients yet. Add your first client →</Empty>}
          {clients.map((c) => (
            <div key={c.id} className="card card-hover p-5"><div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 font-semibold text-snow">{(c.company || c.name)[0].toUpperCase()}</span>
                <div>
                  <p className="font-semibold text-white">{c.company || c.name}</p>
                  <p className="text-sm text-slate-400">{c.company ? c.name : ""}</p>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-slate-500">
                    {c.email && <span className="flex items-center gap-1"><Mail className="size-3" />{c.email}</span>}
                    {c.phone && <span className="flex items-center gap-1"><Phone className="size-3" />{c.phone}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {c.razorpayAccountId
                  ? <span className="badge border-emerald-500/30 bg-emerald-500/10 text-emerald-300"><BadgeCheck className="size-3.5" />Payouts linked · {c.commissionPercent}%</span>
                  : <span className="badge border-amber-500/30 bg-amber-500/10 text-amber-300"><Wallet className="size-3.5" />No payout account</span>}
                {c.feeDuePaise > 0 && (
                  <span className="badge border-amber-500/30 bg-amber-500/10 text-amber-300" title="Razorpay fees from a cancelled event. Deducted automatically from this client's next payouts.">
                    Owes {formatPaise(c.feeDuePaise)} fees
                    <ConfirmButton className="ml-1 underline" message={`Mark ${formatPaise(c.feeDuePaise)} as settled (you received it another way)?`} action={settleFeeDue.bind(null, c.id)}>settle</ConfirmButton>
                  </span>
                )}
                <span className="badge border-white/10 bg-white/5 text-slate-300">{c._count.events} event{c._count.events === 1 ? "" : "s"}</span>
                <Link href={`/business/admin/events/new?client=${c.id}`} className="btn btn-secondary btn-sm"><Plus className="size-3.5" />Event</Link>
                {c._count.events === 0 && (
                  <ConfirmButton className="btn btn-ghost btn-sm hover:text-red-300" message={`Delete client "${c.name}"?`} action={deleteClient.bind(null, c.id)}>
                    <Trash2 className="size-3.5" />
                  </ConfirmButton>
                )}
              </div>
            </div>
            <details className="group mt-3 border-t border-white/5 pt-3 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer items-center gap-1.5 text-sm text-slate-400 hover:text-white"><Wallet className="size-4" />Payout settings<ChevronDown className="size-4 transition group-open:rotate-180" /></summary>
              <div className="animate-fade-up mt-4"><PayoutForm id={c.id} acc={c.razorpayAccountId} pct={c.commissionPercent} /></div>
            </details>
            <details className="group mt-3 border-t border-white/5 pt-3 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer items-center gap-1.5 text-sm text-slate-400 hover:text-white">
                <KeyRound className="size-4" />Portal access
                {c.portalActive && c.portalUsername
                  ? <span className="badge ml-1 border-emerald-500/30 bg-emerald-500/10 py-0.5 text-emerald-300">On · {c.portalUsername}</span>
                  : <span className="badge ml-1 border-white/10 bg-white/5 py-0.5 text-slate-400">Off</span>}
                <ChevronDown className="size-4 transition group-open:rotate-180" />
              </summary>
              <div className="animate-fade-up mt-4 space-y-3">
                <p className="text-xs text-slate-500">The client can sign in at /login to see live sales, attendees, check-ins and payouts for their own events. They can&apos;t change anything.{c.portalLastLoginAt && ` Last login: ${formatDateTime(c.portalLastLoginAt)}.`}</p>
                <PortalForm id={c.id} username={c.portalUsername} active={c.portalActive} hasPassword={!!c.portalPasswordHash} suggestedId={(c.email || c.company || c.name).toLowerCase().replace(/[^a-z0-9._@-]/g, "").slice(0, 60)} />
              </div>
            </details>
            </div>
          ))}
        </div>
        <div className="lg:sticky lg:top-8 lg:self-start"><ClientForm /></div>
      </div>
    </>
  );
}
