"use client";
import { SOURCE_KEY } from "@/lib/sources";
import { submitWith } from "@/lib/submit";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { BadgePercent, Clock, Loader2, Lock, Minus, Plus, ShieldCheck, Ticket, X } from "lucide-react";
import { abandonPayment, bookTickets, previewCoupon, verifyPayment, type BookingState, type Checkout, type CouponState } from "./actions";
import { cn } from "@/lib/utils";

type TT = {
  id: string; name: string; description: string | null; price: number; left: number;
  sale: "OPEN" | "NOT_STARTED" | "ENDED"; saleNote: string | null;
};

type RazorpayCtor = new (opts: Record<string, unknown>) => { open: () => void; on: (ev: string, cb: (r: unknown) => void) => void };
declare global { interface Window { Razorpay?: RazorpayCtor } }

function loadRazorpay(): Promise<RazorpayCtor> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay unavailable")));
    s.onerror = () => reject(new Error("Could not load payment window"));
    document.body.appendChild(s);
  });
}

const MAX = 10;
const inr = (n: number) =>
  n === 0 ? "Free" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export function BookingForm({ eventId, ticketTypes, closed }: { eventId: string; ticketTypes: TT[]; closed?: string }) {
  const [state, action, pending] = useActionState<BookingState, FormData>(bookTickets, {});
  const [coupon, applyCoupon, checking] = useActionState<CouponState, FormData>(previewCoupon, {});
  const [couponInput, setCouponInput] = useState("");
  // where this visit came from (saved by SourceTracker) -> stored with the booking for the owner's analytics
  const [source, setSource] = useState("");
  useEffect(() => { try { setSource(sessionStorage.getItem(SOURCE_KEY) ?? ""); } catch {} }, []);
  const [applied, setApplied] = useState<CouponState | null>(null);
  const [payError, setPayError] = useState("");
  const [verifying, startVerify] = useTransition();
  const [, startCoupon] = useTransition();
  const opened = useRef<string | null>(null);

  const firstOpen = ticketTypes.find((t) => t.sale === "OPEN" && t.left > 0);
  const [qty, setQty] = useState<Record<string, number>>(firstOpen ? { [firstOpen.id]: 1 } : {});
  const count = Object.values(qty).reduce((a, b) => a + b, 0);
  const lines = ticketTypes.filter((t) => (qty[t.id] ?? 0) > 0);
  const subtotal = lines.reduce((s, t) => s + t.price * qty[t.id], 0);
  const basket = useMemo(() => JSON.stringify(Object.entries(qty).filter(([, q]) => q > 0).map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }))), [qty]);

  // a coupon preview is only valid for the basket it was checked against
  const basketAtApply = useRef("");
  useEffect(() => {
    if (coupon.code) { setApplied(coupon); basketAtApply.current = basket; }
  }, [coupon]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (applied && basketAtApply.current !== basket) setApplied(null); }, [basket, applied]);
  const discount = applied?.discount ? Math.min(applied.discount, subtotal) : 0;
  const total = subtotal - discount;

  const step = (t: TT, d: number) =>
    setQty((q) => {
      const cur = q[t.id] ?? 0;
      const next = Math.max(0, Math.min(cur + d, t.left, cur + (MAX - count)));
      return { ...q, [t.id]: next };
    });

  const checkCoupon = () => {
    const fd = new FormData();
    fd.set("eventId", eventId); fd.set("basket", basket); fd.set("coupon", couponInput);
    startCoupon(() => applyCoupon(fd));
  };

  // When the server returns a Razorpay order, open the secure Razorpay Checkout window
  useEffect(() => {
    const co: Checkout | undefined = state.checkout;
    if (!co || opened.current === co.orderId) return;
    opened.current = co.orderId;
    setPayError("");
    loadRazorpay()
      .then((Rzp) => {
        const rzp = new Rzp({
          key: co.keyId, order_id: co.orderId, amount: co.amountPaise, currency: "INR",
          name: co.eventTitle, description: "Event tickets",
          prefill: { name: co.name, email: co.email, contact: co.phone },
          theme: { color: "#9333ea" },
          handler: (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
            startVerify(async () => {
              const res = await verifyPayment({ bookingId: co.bookingId, orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
              if (res?.error) setPayError(res.error);
            }),
          modal: { ondismiss: () => { abandonPayment(co.bookingId); setPayError("Payment cancelled - your seats were released. You can try again."); } },
        });
        rzp.on("payment.failed", () => setPayError("Payment failed. No money was taken - please try again or use another method."));
        rzp.open();
      })
      .catch(() => { abandonPayment(co.bookingId); setPayError("Could not open the payment window. Check your connection and try again."); });
  }, [state.checkout]);

  if (closed) return <div className="rounded-xl bg-white/5 p-5 text-center text-slate-300">{closed}</div>;
  const anyOpen = ticketTypes.some((t) => t.sale === "OPEN" && t.left > 0);

  return (
    <form onSubmit={submitWith(action)} className="space-y-5">
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="basket" value={basket} />
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="coupon" value={applied?.code ?? ""} />
      {/* honeypot - hidden from humans */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />

      {/* Ticket types - choose any mix */}
      <div className="space-y-2.5">
        {ticketTypes.map((t) => {
          const q = qty[t.id] ?? 0;
          const unavailable = t.sale !== "OPEN" || t.left <= 0;
          return (
            <div key={t.id} className={cn("rounded-xl border p-4 transition", q > 0 ? "border-fuchsia-500/70 bg-fuchsia-500/10 ring-4 ring-fuchsia-500/10" : "border-white/10 bg-white/[0.02]", unavailable && "opacity-55")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-white">{t.name}</p>
                  {t.description && <p className="mt-0.5 text-sm text-slate-400">{t.description}</p>}
                  <p className="mt-1.5 font-display font-bold text-white">{inr(t.price)}</p>
                </div>
                {unavailable ? (
                  <span className="shrink-0 rounded-lg bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-400">
                    {t.sale === "NOT_STARTED" ? "Coming soon" : t.sale === "ENDED" ? "Sales ended" : "Sold out"}
                  </span>
                ) : (
                  <div className="flex shrink-0 items-center gap-2">
                    <button type="button" aria-label={`Fewer ${t.name}`} className="btn btn-secondary size-8 p-0" onClick={() => step(t, -1)} disabled={q === 0}><Minus className="size-4" /></button>
                    <span key={q} className="animate-pop w-5 text-center font-semibold tabular-nums text-white">{q}</span>
                    <button type="button" aria-label={`More ${t.name}`} className="btn btn-secondary size-8 p-0" onClick={() => step(t, 1)} disabled={q >= t.left || count >= MAX}><Plus className="size-4" /></button>
                  </div>
                )}
              </div>
              <p className={cn("mt-2 flex items-center gap-1.5 text-xs font-medium",
                t.sale === "NOT_STARTED" ? "text-sky-300" : unavailable ? "text-red-300" : t.left <= 20 ? "text-amber-300" : "text-emerald-300")}>
                {t.saleNote && <Clock className="size-3.5" />}
                {t.sale === "OPEN" && t.left > 0 ? (t.left <= 20 ? `Only ${t.left} left` : "Available") : null}
                {t.saleNote && <span className={t.sale === "OPEN" && t.left > 0 ? "text-slate-400" : ""}>{t.sale === "OPEN" && t.left > 0 ? " · " : ""}{t.saleNote}</span>}
              </p>
            </div>
          );
        })}
      </div>

      {!anyOpen && <div className="rounded-xl bg-red-500/10 p-4 text-center font-medium text-red-300">No tickets are on sale right now</div>}

      {count > 0 && (
        <div className="animate-fade-up space-y-5">
          {/* Coupon */}
          {subtotal > 0 && (applied ? (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm">
              <span className="flex items-center gap-2 text-emerald-300"><BadgePercent className="size-4" /><b>{applied.code}</b> · {applied.label}</span>
              <button type="button" onClick={() => { setApplied(null); setCouponInput(""); }} aria-label="Remove coupon" className="text-slate-400 hover:text-white"><X className="size-4" /></button>
            </div>
          ) : (
            <div>
              <div className="flex gap-2">
                <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} maxLength={32} placeholder="Coupon code" className="input font-mono uppercase" aria-label="Coupon code"
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (couponInput.trim()) checkCoupon(); } }} />
                <button type="button" className="btn btn-secondary shrink-0" onClick={checkCoupon} disabled={!couponInput.trim() || checking}>
                  {checking ? <Loader2 className="size-4 animate-spin" /> : "Apply"}
                </button>
              </div>
              {coupon.error && !applied && <p className="animate-pop mt-1.5 text-xs text-red-300">{coupon.error}</p>}
            </div>
          ))}

          <div className="space-y-3">
            <input name="name" className="input" placeholder="Full name *" required maxLength={80} autoComplete="name" />
            <input name="email" type="email" className="input" placeholder="Email *" required maxLength={254} autoComplete="email" />
            <input name="phone" type="tel" className="input" placeholder="Phone *" required maxLength={20} autoComplete="tel" />
            <p className="-mt-1 text-xs text-slate-500">Your tickets and booking ID will be emailed to you. You need the booking ID, email and phone to manage your booking later.</p>
          </div>

          {/* Summary */}
          <div className="space-y-1.5 border-t border-white/10 pt-4 text-sm">
            {lines.map((t) => (
              <div key={t.id} className="flex justify-between text-slate-400"><span>{qty[t.id]} × {t.name}</span><span className="tabular-nums">{inr(t.price * qty[t.id])}</span></div>
            ))}
            {discount > 0 && <div className="flex justify-between text-emerald-300"><span>Coupon {applied?.code}</span><span className="tabular-nums">− {inr(discount)}</span></div>}
            <div className="flex items-center justify-between pt-1.5">
              <span className="text-slate-300">Total · {count} ticket{count > 1 ? "s" : ""}</span>
              <span key={total} className="animate-pop font-display text-2xl font-bold text-white">{inr(total)}</span>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-400">
            <input type="checkbox" name="agree" required className="mt-0.5 size-4 shrink-0 accent-fuchsia-500" />
            <span>I agree to the <Link href="/terms" target="_blank" className="text-fuchsia-300 underline-offset-2 hover:underline">Terms</Link>, <Link href="/privacy" target="_blank" className="text-fuchsia-300 underline-offset-2 hover:underline">Privacy Policy</Link> and <Link href="/refund-policy" target="_blank" className="text-fuchsia-300 underline-offset-2 hover:underline">Refund Policy</Link>.</span>
          </label>

          {payError && <p className="animate-pop rounded-lg bg-amber-500/10 px-4 py-2.5 text-sm text-amber-300">{payError}</p>}
          {state.error && <p className="animate-pop rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{state.error}</p>}

          <button className="btn btn-primary w-full py-3.5 text-base" disabled={pending || verifying}>
            {pending || verifying ? <Loader2 className="size-5 animate-spin" /> : total === 0 ? <Ticket className="size-5" /> : <Lock className="size-5" />}
            {verifying ? "Confirming payment…" : total === 0 ? (count > 1 ? "Get my free tickets" : "Get my free ticket") : `Pay ${inr(total)} securely`}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
            {total > 0 ? <><ShieldCheck className="size-3.5 text-emerald-400" />Secured by Razorpay · UPI, cards, netbanking</> : "Your QR tickets will appear instantly after booking."}
          </p>
        </div>
      )}
      {anyOpen && count === 0 && <p className="text-center text-sm text-slate-500">Use + to add tickets - you can mix ticket types.</p>}
    </form>
  );
}
