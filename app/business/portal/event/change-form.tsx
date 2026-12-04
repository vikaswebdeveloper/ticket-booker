"use client";
import { useActionState, useEffect, useRef } from "react";
import { Loader2, MessageSquarePlus } from "lucide-react";
import { submitWith } from "@/lib/submit";
import { requestChange, type ChangeState } from "./actions";

export function ChangeRequestForm({ eventId }: { eventId: string }) {
  const [state, action, pending] = useActionState<ChangeState, FormData>(requestChange.bind(null, eventId), {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state.ok]);
  return (
    <form ref={ref} onSubmit={submitWith(action)} className="space-y-3">
      <textarea name="message" required minLength={5} maxLength={2000} rows={4} className="input" placeholder="e.g. Please change the gates-open time to 5:00 PM and add a Student ticket at ₹499." />
      {state.error && <p className="animate-pop text-sm text-red-300">{state.error}</p>}
      {state.ok && <p className="animate-pop text-sm text-emerald-300">Request sent. The event team will review it and update your event.</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <MessageSquarePlus className="size-4" />}Send change request</button>
    </form>
  );
}
