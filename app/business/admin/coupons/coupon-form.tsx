"use client";
import { Select } from "@/components/ui/select";
import { useActionState, useEffect, useRef, useState } from "react";
import { Loader2, Plus, Shuffle } from "lucide-react";
import { submitWith } from "@/lib/submit";
import { createCoupon, type CouponFormState } from "./actions";

export function CouponForm({ events }: { events: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState<CouponFormState, FormData>(createCoupon, {});
  const [type, setType] = useState("PERCENT");
  const [code, setCode] = useState("");
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) { ref.current?.reset(); setCode(""); setType("PERCENT"); } }, [state.ok]);
  const random = () => setCode("SAVE" + Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[n % 31]).join(""));

  return (
    <form ref={ref} onSubmit={submitWith(action)} className="card space-y-4 p-5">
      <h2 className="font-display text-lg font-semibold text-white">New coupon</h2>
      <div>
        <label className="label">Code *</label>
        <div className="flex gap-2">
          <input name="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required maxLength={32} className="input font-mono uppercase" placeholder="EARLY20" />
          <button type="button" onClick={random} className="btn btn-secondary px-3" title="Random code"><Shuffle className="size-4" /></button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Discount *</label>
          <Select name="type" value={type} onChange={setType} ariaLabel="Discount type" options={[{ value: "PERCENT", label: "% off" }, { value: "FLAT", label: "₹ off" }]} />
        </div>
        <div><label className="label">{type === "PERCENT" ? "Percent" : "Rupees"} *</label><input name="value" type="number" min={1} max={type === "PERCENT" ? 100 : 1000000} required className="input" placeholder={type === "PERCENT" ? "20" : "200"} /></div>
      </div>
      <div>
        <label className="label">Valid for</label>
        <Select key={state.ok ?? 0} name="eventId" defaultValue="" ariaLabel="Valid for" options={[{ value: "", label: "All events" }, ...events.map((e) => ({ value: e.id, label: e.title }))]} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Usage limit</label><input name="maxUses" type="number" min={1} className="input" placeholder="Unlimited" /></div>
        <div><label className="label">Min. tickets</label><input name="minTickets" type="number" min={1} max={10} defaultValue={1} className="input" /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Starts <span className="text-slate-500">(IST)</span></label><input name="startsAt" type="datetime-local" className="input" /></div>
        <div><label className="label">Ends <span className="text-slate-500">(IST)</span></label><input name="endsAt" type="datetime-local" className="input" /></div>
      </div>
      {state.error && <p className="animate-pop text-sm text-red-300">{state.error}</p>}
      {state.ok && <p className="animate-pop text-sm text-emerald-300">Coupon created.</p>}
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}Create coupon</button>
    </form>
  );
}
