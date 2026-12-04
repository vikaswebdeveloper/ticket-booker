"use client";
import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

const Wa = () => <svg viewBox="0 0 24 24" className="size-4" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.29A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.33.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41" /></svg>;
const X = () => <svg viewBox="0 0 24 24" className="size-4" fill="currentColor"><path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.63 7.58H.48l8.6-9.83L0 1.15h7.59l5.24 6.93zM17.6 20.64h2.04L6.48 3.24H4.3z" /></svg>;
const Fb = () => <svg viewBox="0 0 24 24" className="size-4" fill="currentColor"><path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07" /></svg>;

export function ShareBar({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => window.location.origin + path;
  const open = (u: string) => window.open(u, "_blank", "noopener,noreferrer,width=600,height=600");
  const btn = "grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition duration-300 hover:-translate-y-1 hover:text-white";
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" title="Share on WhatsApp" className={`${btn} hover:border-emerald-500/50 hover:bg-emerald-500/15`} onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${title} - get tickets: ${url()}`)}`)}><Wa /></button>
      <button type="button" title="Share on X" className={`${btn} hover:border-white/30`} onClick={() => open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url())}`)}><X /></button>
      <button type="button" title="Share on Facebook" className={`${btn} hover:border-blue-500/50 hover:bg-blue-500/15`} onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)}><Fb /></button>
      <button type="button" title="Copy link" className={`${btn} hover:border-fuchsia-500/50`} onClick={async () => { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 1600); }}>
        {copied ? <Check className="animate-pop size-4 text-emerald-400" /> : <Link2 className="size-4" />}
      </button>
      <button type="button" title="More…" className={btn} onClick={() => navigator.share ? navigator.share({ title, url: url() }).catch(() => {}) : navigator.clipboard.writeText(url())}>
        <Share2 className="size-4" />
      </button>
    </div>
  );
}
