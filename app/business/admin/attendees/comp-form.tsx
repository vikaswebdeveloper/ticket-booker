"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { Gift, Loader2, X } from "lucide-react";
import Link from "next/link";
import { submitWith } from "@/lib/submit";
import { Select } from "@/components/ui/select";
import { issueCompPasses, type CompState } from "./actions";

export function CompPasses({ eventId, types }: { eventId: string; types: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<CompState, FormData>(issueCompPasses.bind(null, eventId), {});
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(types[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) { ref.current?.reset(); setQty("1"); } }, [state.ok]);

  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary"><Gift className="size-4" />Issue complimentary passes</button>;
  return (
    <div className="animate-fade-in fixed inset-0 z-[80] grid place-items-center bg-black/60 p-4 backdrop-blur-[2px]" onClick={() => setOpen(false)}>
      <form ref={ref} onSubmit={submitWith(action)} onClick={(e) => e.stopPropagation()} className="card animate-pop w-full max-w-md space-y-3 bg-ink-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><Gift className="size-5 text-fuchsia-300" />Complimentary passes</h2>
            <p className="text-sm text-slate-400">Free passes for guests, sponsors or media. They&apos;re extra seats (not taken from tickets on sale) and emailed with QR codes.</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-slate-500 hover:text-white"><X className="size-5" /></button>
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Select name="ticketTypeId" value={type} onChange={setType} ariaLabel="Ticket type" options={types.map((t) => ({ value: t.id, label: t.name }))} />
          <Select name="quantity" value={qty} onChange={setQty} ariaLabel="Number of passes" className="w-28" options={Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: `${i + 1} pass${i ? "es" : ""}` }))} />
        </div>
        <input name="name" required maxLength={80} placeholder="Guest name *" className="input" />
        <input name="email" type="email" required maxLength={254} placeholder="Guest email * (passes are sent here)" className="input" />
        <input name="phone" type="tel" maxLength={20} placeholder="Phone (optional)" className="input" />
        <input name="note" maxLength={120} placeholder="Note for your records, e.g. Sponsor - Acme" className="input" />
        {state.error && <p className="animate-pop text-sm text-red-300">{state.error}</p>}
        {state.ok && (
          <p className="animate-pop rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            {state.ok.count} pass{state.ok.count > 1 ? "es" : ""} issued and emailed to {state.ok.email}. <Link href={`/t/${state.ok.bookingId}`} target="_blank" className="underline">View passes</Link>
          </p>
        )}
        <button className="btn btn-primary w-full" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Gift className="size-4" />}Issue passes</button>
      </form>
    </div>
  );
}
