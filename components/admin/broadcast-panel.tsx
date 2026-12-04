"use client";
import { useActionState, useState } from "react";
import { CheckCircle2, Loader2, Megaphone, Send } from "lucide-react";
import { Select } from "@/components/ui/select";
import { broadcastToAttendees, type BroadcastState } from "@/app/business/admin/events/broadcast-actions";
import { submitWith } from "@/lib/submit";
import { formatDateTime } from "@/lib/utils";

type Past = { id: string; subject: string; audience: string; recipients: number; sent: number; failed: number; createdAt: Date };

/** "Message attendees": email ticket holders about changes (all, not arrived yet, or one ticket type) + history. */
export function BroadcastPanel({ eventId, types, counts, past }: {
  eventId: string; types: { id: string; name: string }[]; counts: Record<string, number>; past: Past[];
}) {
  const [state, action, pending] = useActionState<BroadcastState, FormData>(broadcastToAttendees.bind(null, eventId), {});
  const [audience, setAudience] = useState("ALL");
  const label = (a: string) => a === "ALL" ? "All ticket holders" : a === "NOT_ARRIVED" ? "Not checked in yet" : `${types.find((t) => `TYPE:${t.id}` === a)?.name ?? "Ticket type"} holders`;
  const options = ["ALL", "NOT_ARRIVED", ...types.map((t) => `TYPE:${t.id}`)].map((a) => ({ value: a, label: label(a), hint: `${counts[a] ?? 0} people` }));
  const n = counts[audience] ?? 0;

  return (
    <section className="card mt-6 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-display font-semibold text-white"><Megaphone className="size-4 text-fuchsia-300" />Message attendees</h2>
      <p className="mt-1 text-sm text-slate-400">Email ticket holders about a time change, venue update or anything they should know. Each person gets it once.</p>
      <form onSubmit={(e) => { if (!confirm(`Send this email to ${n} ${n === 1 ? "person" : "people"}?`)) { e.preventDefault(); return; } submitWith(action)(e); }} className="mt-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[240px_1fr]">
          <div><label className="label">Send to</label><Select name="audience" value={audience} onChange={setAudience} ariaLabel="Send to" options={options} /></div>
          <div><label className="label" htmlFor="bc-subject">Subject</label><input id="bc-subject" name="subject" required minLength={3} maxLength={120} className="input" placeholder="e.g. Gates now open at 5 PM" /></div>
        </div>
        <div><label className="label" htmlFor="bc-message">Message</label><textarea id="bc-message" name="message" required minLength={10} maxLength={5000} rows={4} className="input" placeholder="Write your update. Plain text; line breaks are kept." /></div>
        {state.error && <p className="rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{state.error}</p>}
        {state.ok && <p className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300"><CheckCircle2 className="size-4" />Sending to {state.ok.recipients} {state.ok.recipients === 1 ? "person" : "people"}. It goes out in the background.</p>}
        <button className="btn btn-primary" disabled={pending || n === 0}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}Send to {n} {n === 1 ? "person" : "people"}</button>
      </form>
      {past.length > 0 && (
        <div className="mt-6 border-t border-white/10 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Sent messages</p>
          <ul className="mt-2 space-y-2">
            {past.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 text-sm">
                <span className="min-w-0"><b className="text-white">{p.subject}</b><span className="block text-xs text-slate-500">{label(p.audience)} · {formatDateTime(p.createdAt)}</span></span>
                <span className="text-xs text-slate-400">{p.sent + p.failed < p.recipients ? `Sending… ${p.sent}/${p.recipients}` : `${p.sent} sent${p.failed ? ` · ${p.failed} failed` : ""}`}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
