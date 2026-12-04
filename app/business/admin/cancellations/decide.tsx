"use client";
import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { approveCancellation, rejectCancellation } from "./actions";

export function Decide({ id, refund }: { id: string; refund: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap justify-end gap-2">
        <button className="btn btn-secondary btn-sm" disabled={pending} onClick={() => setRejecting(!rejecting)}><X className="size-3.5" />Reject</button>
        <button className="btn btn-primary btn-sm" disabled={pending}
          onClick={() => confirm(`Approve and refund ${refund}? The tickets will stop working and the seats go back on sale.`) &&
            start(async () => { const r = await approveCancellation(id); setError(r.error ?? ""); })}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}Approve & refund {refund}
        </button>
      </div>
      {rejecting && (
        <form action={(fd) => start(() => rejectCancellation(id, fd))} className="animate-fade-up flex gap-2">
          <input name="note" maxLength={300} className="input py-2" placeholder="Note for your records (optional)" />
          <button className="btn btn-danger btn-sm" disabled={pending}>Confirm reject</button>
        </form>
      )}
      {error && <p className="text-right text-sm text-red-300">{error}</p>}
    </div>
  );
}
