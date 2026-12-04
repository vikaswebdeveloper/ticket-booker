"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* Colors come from CSS variables (see globals.css → chart palette), so they switch with the theme. */

const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const num = (n: number) => n.toLocaleString("en-IN");
const compactINR = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)}L` : n >= 1e3 ? `₹${+(n / 1e3).toFixed(1)}k` : `₹${n}`);

function niceMax(v: number) {
  if (v <= 0) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const m = v / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/* ---------------- Area chart (sales over time) ---------------- */

export type DailyPoint = { label: string; tickets: number; revenue: number };

export function SalesAreaChart({ data, height = 240 }: { data: DailyPoint[]; height?: number }) {
  const [metric, setMetric] = useState<"tickets" | "revenue">("tickets");
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId().replace(/:/g, "");

  const pad = { l: 48, r: 12, t: 12, b: 26 };
  const W = Math.max(0, width - pad.l - pad.r);
  const H = height - pad.t - pad.b;
  const values = data.map((d) => d[metric]);
  const max = niceMax(Math.max(...values, 0));
  const total = values.reduce((a, b) => a + b, 0);
  const x = (i: number) => pad.l + (data.length <= 1 ? W / 2 : (i / (data.length - 1)) * W);
  const y = (v: number) => pad.t + H - (v / max) * H;
  const fmt = metric === "revenue" ? inr : num;
  const axisFmt = metric === "revenue" ? compactINR : num;

  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(values.length - 1)},${pad.t + H} L${x(0)},${pad.t + H} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(W / 70))));

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = data.length <= 1 ? 0 : Math.round((px / r.width) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{metric === "tickets" ? "Tickets sold" : "Revenue"} · last {data.length} days</p>
          <p key={metric} className="animate-pop font-display text-2xl font-bold text-white">{fmt(total)}</p>
        </div>
        <div className="flex rounded-lg border border-white/10 bg-white/5 p-0.5 text-xs font-medium">
          {(["tickets", "revenue"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMetric(m)}
              className={cn("rounded-md px-3 py-1.5 capitalize transition", metric === m ? "bg-white/10 text-white shadow" : "text-slate-400 hover:text-white")}>
              {m}
            </button>
          ))}
        </div>
      </div>
      <div ref={ref} className="relative" style={{ height }}>
        {width === 0 && <div className="skeleton h-full w-full" />}
        {width > 0 && (
          <svg width={width} height={height} className="overflow-visible" role="img" aria-label={`${metric} per day`}>
            <defs>
              <linearGradient id={`fill-${uid}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-accent)" stopOpacity="0.32" />
                <stop offset="100%" stopColor="var(--chart-accent)" stopOpacity="0" />
              </linearGradient>
              <clipPath id={`clip-${uid}`}>
                <rect key={metric} x={pad.l} y={0} height={height} width={0}>
                  <animate attributeName="width" from="0" to={W + 4} dur="1.1s" fill="freeze" calcMode="spline" keySplines=".2 .7 .2 1" keyTimes="0;1" />
                </rect>
              </clipPath>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={pad.l + W} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeDasharray={t === 0 ? undefined : "3 4"} />
                <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-500 text-[11px] tabular-nums">{axisFmt(Math.round(t))}</text>
              </g>
            ))}
            {data.map((d, i) => i % every === 0 && (
              <text key={i} x={x(i)} y={height - 6} textAnchor="middle" className="fill-slate-500 text-[11px]">{d.label}</text>
            ))}
            <g clipPath={`url(#clip-${uid})`}>
              <path d={area} fill={`url(#fill-${uid})`} />
              <path d={line} fill="none" stroke="var(--chart-accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
            {hover !== null && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + H} stroke="var(--chart-crosshair)" />
                <circle cx={x(hover)} cy={y(values[hover])} r={5} fill="var(--chart-accent)" stroke="var(--chart-surface)" strokeWidth={2} />
              </g>
            )}
            <rect x={pad.l} y={pad.t} width={W} height={H} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
          </svg>
        )}
        {hover !== null && width > 0 && (
          <div
            className="pointer-events-none absolute z-10 min-w-32 rounded-lg border border-white/10 bg-ink-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
            style={{ left: Math.min(Math.max(x(hover) - 64, 0), width - 140), top: Math.max(0, y(values[hover]) - 70) }}
          >
            <p className="text-slate-400">{data[hover].label}</p>
            <p className="mt-0.5 font-semibold text-white">{num(data[hover].tickets)} tickets</p>
            <p className="text-slate-300">{inr(data[hover].revenue)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Donut ---------------- */

export type Segment = { label: string; value: number; color: string };

export function Donut({ segments, centerLabel, format = "number", size = 168, thickness = 18 }: { segments: Segment[]; centerLabel: string; format?: "number" | "inr"; size?: number; thickness?: number }) {
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => { const t = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(t); }, []);
  const f = format === "inr" ? inr : num;
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = (size - thickness) / 2;
  const C = 2 * Math.PI * r;
  const gap = segments.filter((s) => s.value > 0).length > 1 ? 3 : 0;

  const arcs = useMemo(() => {
    let acc = 0;
    return segments.map((s) => {
      const len = total ? (s.value / total) * C : 0;
      const a = { start: acc, len };
      acc += len;
      return a;
    });
  }, [segments, total, C]);

  const shown = active !== null ? segments[active] : null;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label={centerLabel}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--chart-track)" strokeWidth={thickness} />
          {total > 0 && segments.map((s, i) => {
            const len = Math.max(0, arcs[i].len - gap);
            if (len <= 0) return null;
            return (
              <circle
                key={s.label}
                cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke={s.color} strokeWidth={active === i ? thickness + 4 : thickness}
                strokeDasharray={`${ready ? len : 0} ${C}`}
                strokeDashoffset={-arcs[i].start - gap / 2}
                className="cursor-pointer"
                style={{ transition: `stroke-dasharray 1s cubic-bezier(.2,.7,.2,1) ${i * 120}ms, stroke-width .2s, opacity .2s`, opacity: active === null || active === i ? 1 : 0.35 }}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p key={shown?.label ?? "total"} className="animate-pop font-display text-2xl font-bold text-white tabular-nums">
              {shown ? f(shown.value) : f(total)}
            </p>
            <p className="max-w-24 truncate text-xs text-slate-400">{shown ? shown.label : centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1.5">
        {segments.map((s, i) => (
          <li key={s.label}
            onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}
            className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1 text-sm transition", active === i && "bg-white/5")}>
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="min-w-0 flex-1 truncate text-slate-300">{s.label}</span>
            <span className="font-medium tabular-nums text-white">{f(s.value)}</span>
            <span className="w-10 text-right text-xs tabular-nums text-slate-500">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
        {total === 0 && <li className="px-2 text-sm text-slate-500">No data yet</li>}
      </ul>
    </div>
  );
}

/* ---------------- Horizontal bars ---------------- */

export function BarList({ rows, format = "number", emptyText = "No data yet" }: { rows: { label: string; value: number; sub?: string; max?: number }[]; format?: "number" | "inr"; emptyText?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 50); return () => clearTimeout(t); }, []);
  const f = format === "inr" ? inr : num;
  const globalMax = Math.max(...rows.map((r) => r.value), 1);
  if (rows.length === 0) return <p className="text-sm text-slate-500">{emptyText}</p>;
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => {
        const pct = (r.value / (r.max ?? globalMax)) * 100;
        return (
          <li key={r.label} className="group">
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-slate-300 group-hover:text-white">{r.label}</span>
              <span className="shrink-0 font-medium tabular-nums text-white">{f(r.value)}{r.sub && <span className="ml-1 text-xs font-normal text-slate-500">{r.sub}</span>}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full" style={{ background: "var(--chart-track)" }}>
              <div
                className="h-full rounded-full transition-[width,filter] duration-1000 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:brightness-125"
                style={{ width: ready ? `${Math.max(pct, r.value > 0 ? 2 : 0)}%` : "0%", background: "var(--chart-accent)", transitionDelay: `${i * 90}ms` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
