"use client";
import { submitWith } from "@/lib/submit";
import { useActionState, useState } from "react";
import { Loader2, TicketX } from "lucide-react";
import { requestCancellation, type CancelState } from "./actions";

type T = { id: string; code: string; type: string; pricePaise: number };
const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(paise / 100);

export function CancelForm({ bookingId, tickets, deadline }: { bookingId: string; tickets: T[]; deadline: string }) {
  const [state, action, pending] = useActionState<CancelState, FormData>(requestCancellation.bind(null, bookingId), {});
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const free = tickets.every((t) => t.pricePaise === 0);
  // same rule as the server: 50% of what was paid, rounded down to a whole rupee
  const refund = Math.floor((tickets.filter((t) => picked.includes(t.id)).reduce((s, t) => s + t.pricePaise, 0) * 0.5) / 100) * 100;

  if (state.ok) {
    return <div className="card animate-pop p-6 text-center text-sm text-emerald-300">Cancellation request sent. The organizer will review it - you&apos;ll be refunded 50% to your original payment method once it&apos;s approved.</div>;
  }
  if (!open) {
    return (
      <div className="no-print text-center">
        <button onClick={() => setOpen(true)} className="btn btn-ghost text-sm text-slate-400"><TicketX className="size-4" />Can&apos;t make it? Request a cancellation</button>
        <p className="text-xs text-slate-500">Possible until {deadline}{free ? "" : " · 50% refund"}</p>
      </div>
    );
  }
  return (
    <form onSubmit={submitWith(action)} className="card animate-fade-up no-print space-y-4 p-6">
      <div>
        <h3 className="font-display text-lg font-semibold text-white">Request a cancellation</h3>
        <p className="mt-1 text-sm text-slate-400">{free
          ? <>Select the tickets you want to cancel - your free seats are released for someone else. Open until {deadline}.</>
          : <>Select the tickets you want to cancel. If the organizer approves, you get <b className="text-white">50%</b> of their price back. Open until {deadline}.</>}</p>
      </div>
      <div className="space-y-2">
        {tickets.map((t) => (
          <label key={t.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 px-4 py-3 transition has-[:checked]:border-fuchsia-500/60 has-[:checked]:bg-fuchsia-500/10">
            <input type="checkbox" name="ticketIds" value={t.id} checked={picked.includes(t.id)} className="size-4 accent-fuchsia-500"
              onChange={(e) => { setConfirming(false); setPicked((p) => (e.target.checked ? [...p, t.id] : p.filter((x) => x !== t.id))); }} />
            <span className="font-mono text-sm text-white">{t.code}</span>
            <span className="ml-auto text-xs text-slate-400">{t.type} · {inr(t.pricePaise)}</span>
          </label>
        ))}
      </div>
      <div><label className="label">Reason (optional)</label><textarea name="reason" rows={2} maxLength={500} className="input" /></div>
      {picked.length > 0 && refund > 0 && <p className="text-sm text-slate-300">Refund if approved: <b className="text-white">{inr(refund)}</b> for {picked.length} ticket{picked.length > 1 ? "s" : ""}</p>}
      {state.error && <p className="animate-pop rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{state.error}</p>}
      {confirming ? (
        <div className="animate-pop space-y-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <p className="text-sm text-slate-200">
            Cancel <b>{picked.length} ticket{picked.length > 1 ? "s" : ""}</b>? Once the organizer approves,{" "}
            {refund > 0 ? <>you&apos;ll get <b>{inr(refund)}</b> back and </> : null}
            {picked.length > 1 ? "these tickets" : "this ticket"} will stop working. Until then {picked.length > 1 ? "they stay" : "it stays"} valid.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="btn btn-secondary flex-1">Go back</button>
            <button className="btn btn-danger flex-1" disabled={pending || picked.length === 0}>{pending && <Loader2 className="size-4 animate-spin" />}Yes, send request</button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <button type="button" onClick={() => setOpen(false)} className="btn btn-secondary flex-1">Keep my tickets</button>
          <button type="button" onClick={() => setConfirming(true)} className="btn btn-danger flex-1" disabled={picked.length === 0}>Continue</button>
        </div>
      )}
    </form>
  );
}
