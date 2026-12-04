"use client";
import { useActionState, useState } from "react";
import { Ban, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { submitWith } from "@/lib/submit";
import { cancelEvent, type CancelEventState } from "../actions";

/** Danger zone: cancel the whole event (or retry refunds after a cancellation). */
export function CancelEvent({ eventId, title, cancelled, toRefund, paidOrders }: { eventId: string; title: string; cancelled: boolean; toRefund: number; paidOrders: number }) {
  const [state, action, pending] = useActionState<CancelEventState, FormData>(cancelEvent.bind(null, eventId), {});
  const [open, setOpen] = useState(false);
  const r = state.result;

  if (cancelled) {
    return (
      <div className="card mt-6 border-red-500/30 p-6">
        <h3 className="flex items-center gap-2 font-semibold text-white"><Ban className="size-4 text-red-300" />This event is cancelled</h3>
        <p className="mt-1 text-sm text-slate-400">{toRefund > 0 ? `${toRefund} booking${toRefund > 1 ? "s" : ""} still need a refund (a previous attempt failed).` : "Every booking has been refunded or cancelled and customers were emailed."}</p>
        {r && <p className="animate-pop mt-2 text-sm text-emerald-300">Refunded {r.refunded} · emailed {r.emailed}{r.failed ? ` · ${r.failed} failed - try again` : ""}</p>}
        {toRefund > 0 && (
          <form onSubmit={submitWith(action)} className="mt-3">
            <input type="hidden" name="confirmTitle" value={title} />
            <button className="btn btn-danger btn-sm" disabled={pending}>{pending ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />}Retry remaining refunds</button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="card mt-10 border-red-500/20 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-white">Cancel event</h3>
          <p className="text-sm text-slate-400">Stops sales, refunds every buyer in full ({paidOrders} order{paidOrders === 1 ? "" : "s"}), emails them and marks the event page as cancelled. Razorpay&apos;s fees are charged to the client and recovered from their next payouts.</p>
        </div>
        {!open && <button type="button" onClick={() => setOpen(true)} className="btn btn-danger"><Ban className="size-4" />Cancel event</button>}
      </div>
      {open && (
        <form onSubmit={submitWith(action)} className="animate-fade-up mt-5 space-y-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4">
          <div><label className="label">Reason (shown to customers, optional)</label><input name="reason" maxLength={500} className="input" placeholder="e.g. Venue unavailable due to heavy rain" /></div>
          <div>
            <label className="label">Type the event title to confirm: <b className="text-white">{title}</b></label>
            <input name="confirmTitle" required maxLength={300} autoComplete="off" className="input" />
          </div>
          {state.error && <p className="text-sm text-red-300">{state.error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn btn-secondary">Keep event</button>
            <button className="btn btn-danger" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Ban className="size-4" />}{pending ? "Cancelling and refunding..." : "Cancel event and refund everyone"}</button>
          </div>
        </form>
      )}
      {r && <p className="mt-3 flex items-center gap-2 text-sm text-emerald-300"><CheckCircle2 className="size-4" />Done: refunded {r.refunded}, emailed {r.emailed}{r.failed ? `, ${r.failed} failed` : ""}.</p>}
    </div>
  );
}
