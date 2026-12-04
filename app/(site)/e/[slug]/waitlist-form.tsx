"use client";
import { useActionState, useState } from "react";
import { BellPlus, CheckCircle2, Loader2 } from "lucide-react";
import { submitWith } from "@/lib/submit";
import { Select } from "@/components/ui/select";
import { joinWaitlist, type WaitlistState } from "./waitlist-actions";

export function WaitlistForm({ eventId, types }: { eventId: string; types: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<WaitlistState, FormData>(joinWaitlist, {});
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(types[0]?.id ?? "");
  const [qty, setQty] = useState("1");

  if (state.ok) {
    return (
      <div className="card animate-pop flex gap-3 p-5 text-sm">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-400" />
        <p className="text-slate-300">
          {state.ok.already ? "You're already on the waitlist" : "You're on the waitlist"}
          {state.ok.type && <> for <b className="text-white">{state.ok.type}</b></>}
          {state.ok.position > 0 && <> (position <b className="text-white">#{state.ok.position}</b>)</>}. We&apos;ll email you if seats free up - first come, first served.
        </p>
      </div>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="card card-hover flex w-full items-center gap-3 p-5 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-fuchsia-500/15"><BellPlus className="size-5 text-fuchsia-300" /></span>
        <span><span className="block font-semibold text-white">Sold out? Join the waitlist</span><span className="text-sm text-slate-400">Get an email if {types.length > 1 ? "tickets" : types[0]?.name ?? "tickets"} free up.</span></span>
      </button>
    );
  }
  return (
    <form onSubmit={submitWith(action)} className="card animate-fade-up space-y-3 p-5">
      <p className="flex items-center gap-2 font-semibold text-white"><BellPlus className="size-4 text-fuchsia-300" />Join the waitlist</p>
      <input type="hidden" name="eventId" value={eventId} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <div className="grid grid-cols-[1fr_auto] gap-2">
        {types.length > 1
          ? <Select name="ticketTypeId" value={type} onChange={setType} ariaLabel="Ticket type" options={types.map((t) => ({ value: t.id, label: t.name }))} />
          : <><input type="hidden" name="ticketTypeId" value={type} /><div className="input flex items-center text-slate-300">{types[0]?.name}</div></>}
        <Select name="quantity" value={qty} onChange={setQty} ariaLabel="How many tickets" className="w-24" options={Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: `${i + 1} ticket${i ? "s" : ""}` }))} />
      </div>
      <input name="name" required maxLength={80} placeholder="Full name *" autoComplete="name" className="input" />
      <input name="email" type="email" required maxLength={254} placeholder="Email *" autoComplete="email" className="input" />
      <input name="phone" type="tel" required maxLength={20} placeholder="Phone *" autoComplete="tel" className="input" />
      {state.error && <p className="animate-pop rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{state.error}</p>}
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <BellPlus className="size-4" />}Notify me</button>
      <p className="text-center text-xs text-slate-500">No payment now. Seats are offered first come, first served.</p>
    </form>
  );
}
