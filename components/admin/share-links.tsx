"use client";
import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { SHARE_SOURCES, cleanSource, sourceLabel } from "@/lib/sources";

/** Tracked links for an event (?ref=...): bookings made through them show up under "Sales by source". */
export function ShareLinks({ slug }: { slug: string }) {
  const [copied, setCopied] = useState("");
  const [custom, setCustom] = useState("");
  const copy = async (ref: string) => {
    await navigator.clipboard.writeText(`${window.location.origin}/e/${slug}?ref=${encodeURIComponent(ref)}`);
    setCopied(ref); setTimeout(() => setCopied(""), 1500);
  };
  const customRef = cleanSource(custom.replace(/\s+/g, "-"));
  return (
    <section className="card mt-6 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-display font-semibold text-white"><Link2 className="size-4 text-fuchsia-300" />Tracked share links</h2>
      <p className="mt-1 text-sm text-slate-400">Use a different link on each channel to see which one sells (Sales by source).</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {SHARE_SOURCES.map((s) => (
          <button key={s} type="button" onClick={() => copy(s)} className="btn btn-secondary btn-sm">
            {copied === s ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}{copied === s ? "Copied!" : sourceLabel(s)}
          </button>
        ))}
      </div>
      <form className="mt-3 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); if (customRef) copy(customRef); }}>
        <input value={custom} onChange={(e) => setCustom(e.target.value.slice(0, 40))} placeholder="Custom, e.g. college-fest-poster" aria-label="Custom source name" className="input py-2" />
        <button className="btn btn-secondary btn-sm shrink-0" disabled={!customRef}>{copied && copied === customRef ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}Copy</button>
      </form>
    </section>
  );
}
