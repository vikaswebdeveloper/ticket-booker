"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Small "copy to clipboard" button (e.g. for the booking ID). */
export function CopyText({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch {} }}
      className="no-print inline-flex items-center gap-1 rounded-md border border-white/10 px-1.5 py-0.5 text-[11px] font-medium text-slate-400 transition hover:border-white/25 hover:text-white"
      aria-label={`${label} ${text}`}
    >
      {done ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}{done ? "Copied" : label}
    </button>
  );
}
