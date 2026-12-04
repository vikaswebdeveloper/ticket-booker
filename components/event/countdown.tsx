"use client";
import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { Days: Math.floor(s / 86400), Hours: Math.floor((s % 86400) / 3600), Mins: Math.floor((s % 3600) / 60), Secs: s % 60 };
}

export function Countdown({ start, end }: { start: string; end?: string | null }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <div className="flex gap-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-[64px] w-16 sm:w-[4.5rem]" />)}</div>;

  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : s + 3 * 3600 * 1000;
  if (now >= e) return null;
  if (now >= s) {
    return (
      <div className="animate-pop inline-flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3 font-semibold text-emerald-300">
        Happening now
      </div>
    );
  }
  const p = parts(s - now);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Starts in</span>
      <div className="flex gap-2">
        {Object.entries(p).map(([label, v]) => (
          <div key={label} className="card w-16 py-2 text-center sm:w-[4.5rem]">
            <span key={v} className="animate-pop block font-display text-2xl font-bold tabular-nums text-white">{String(v).padStart(2, "0")}</span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
