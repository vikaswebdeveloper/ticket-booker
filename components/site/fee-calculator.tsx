"use client";
import { useState } from "react";
import { formatPaise } from "@/lib/utils";

/** Estimated Razorpay fee: about 2% + 18% GST (the exact fee depends on the payment method). */
const RZP_PERCENT = 2 * 1.18;

/** "What do I receive?" calculator for the pricing page (2% platform fee + Razorpay fee). */
export function FeeCalculator({ platformPercent }: { platformPercent: number }) {
  const [price, setPrice] = useState(200);
  const [count, setCount] = useState(300);
  const sales = Math.max(0, price) * Math.max(0, count) * 100; // paise
  const ours = Math.round((sales * platformPercent) / 100);
  const rzp = Math.round((sales * RZP_PERCENT) / 100);
  const num = (v: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(v) || 0)));
  const row = "flex items-center justify-between gap-4 py-2";
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="calc-price">Ticket price (₹)</label><input id="calc-price" type="number" inputMode="numeric" min={0} max={100000} value={price} onChange={(e) => setPrice(num(e.target.value, 100000))} className="input" /></div>
        <div><label className="label" htmlFor="calc-count">Tickets sold</label><input id="calc-count" type="number" inputMode="numeric" min={0} max={100000} value={count} onChange={(e) => setCount(num(e.target.value, 100000))} className="input" /></div>
      </div>
      <div className="mt-4 text-sm" aria-live="polite">
        <p className={row}><span className="text-slate-400">Ticket sales</span><span className="tabular-nums text-white">{formatPaise(sales)}</span></p>
        <p className={row}><span className="text-slate-400">Our fee ({platformPercent}%)</span><span className="tabular-nums text-slate-300">- {formatPaise(ours)}</span></p>
        <p className={row}><span className="text-slate-400">Razorpay fee (about 2% + GST)</span><span className="tabular-nums text-slate-300">- {formatPaise(rzp)}</span></p>
        <p className={`${row} mt-1 border-t border-white/10 pt-3 text-base font-semibold`}><span className="text-white">You receive</span><span className="tabular-nums text-emerald-300">{formatPaise(Math.max(0, sales - ours - rzp))}</span></p>
      </div>
      <p className="mt-3 text-xs text-slate-500">Estimate. Razorpay&apos;s exact fee depends on how each buyer pays (UPI, card, netbanking).</p>
    </div>
  );
}
