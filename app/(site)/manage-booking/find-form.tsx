"use client";
import { useActionState } from "react";
import { Loader2, Search } from "lucide-react";
import { submitWith } from "@/lib/submit";
import { findBooking, type FindState } from "./actions";

export function FindForm() {
  const [state, action, pending] = useActionState<FindState, FormData>(findBooking, {});
  return (
    <form onSubmit={submitWith(action)} className="card space-y-5 p-6 sm:p-8">
      <div>
        <label className="label" htmlFor="bookingId">Booking ID *</label>
        <input id="bookingId" name="bookingId" required maxLength={64} autoComplete="off" spellCheck={false} placeholder="e.g. a4TFVDVpEKeDZgCVW_-T-WjB9azbXLH8" className="input font-mono sm:text-xs" />
        <p className="mt-1 text-xs text-slate-500">You&apos;ll find it in your tickets email. Copy and paste it here.</p>
      </div>
      <div><label className="label" htmlFor="email">Email used for booking *</label><input id="email" name="email" type="email" required maxLength={254} autoComplete="email" className="input" /></div>
      <div><label className="label" htmlFor="phone">Phone used for booking *</label><input id="phone" name="phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="+91" className="input" /></div>
      {state.error && <p className="animate-pop rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{state.error}</p>}
      <button className="btn btn-primary w-full py-3" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />} Find my booking
      </button>
    </form>
  );
}
