"use client";
import { submitWith } from "@/lib/submit";
import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Eye, EyeOff, KeyRound, Loader2, RefreshCw, UserPlus } from "lucide-react";
import { createClient, savePortalAccess, updateClientPayout, type ClientState } from "./actions";

function PayoutFields({ acc, pct }: { acc?: string | null; pct?: number }) {
  return (
    <>
      <div>
        <label className="label">Razorpay linked account ID</label>
        <input name="razorpayAccountId" className="input font-mono" defaultValue={acc ?? ""} placeholder="acc_XXXXXXXXXXXXXX" pattern="acc_[A-Za-z0-9]{14}" />
        <p className="mt-1 text-xs text-slate-500">From Razorpay Dashboard → Route → Linked Accounts. Leave empty until the client is activated.</p>
      </div>
      <div>
        <label className="label">Your commission (%)</label>
        <input name="commissionPercent" type="number" min={0} max={50} step={0.1} className="input" defaultValue={pct ?? 2} />
      </div>
    </>
  );
}

export function ClientForm() {
  const [state, action, pending] = useActionState<ClientState, FormData>(createClient, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state.ok]);
  return (
    <form ref={ref} onSubmit={submitWith(action)} className="card space-y-4 p-5">
      <h2 className="font-display text-lg font-semibold text-white">Add client</h2>
      <div><label className="label">Contact name *</label><input name="name" className="input" required maxLength={100} /></div>
      <div><label className="label">Company / organization</label><input name="company" className="input" maxLength={120} /></div>
      <div><label className="label">Email</label><input name="email" type="email" className="input" maxLength={254} /></div>
      <div><label className="label">Phone</label><input name="phone" type="tel" className="input" maxLength={20} /></div>
      <PayoutFields />
      {state.error && <p className="text-sm text-red-300">{state.error}</p>}
      {state.ok && <p className="animate-pop text-sm text-emerald-300">Client added.</p>}
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}Add client</button>
    </form>
  );
}

export function PayoutForm({ id, acc, pct }: { id: string; acc: string | null; pct: number }) {
  const [state, action, pending] = useActionState<ClientState, FormData>(updateClientPayout.bind(null, id), {});
  return (
    <form onSubmit={submitWith(action)} className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_160px_auto] sm:items-start">
      <PayoutFields acc={acc} pct={pct} />
      <button className="btn btn-secondary sm:mt-7" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : state.ok ? <Check className="size-4 text-emerald-400" /> : null}Save
      </button>
      {state.error && <p className="text-sm text-red-300 sm:col-span-3">{state.error}</p>}
    </form>
  );
}

function randomPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => chars[n % chars.length]).join("");
}

export function PortalForm({ id, username, active, hasPassword, suggestedId }: { id: string; username: string | null; active: boolean; hasPassword: boolean; suggestedId: string }) {
  const [state, action, pending] = useActionState<ClientState, FormData>(savePortalAccess.bind(null, id), {});
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(true);
  const [loginId, setLoginId] = useState(username ?? suggestedId);
  const [saved, setSaved] = useState<{ id: string; pw: string } | null>(null);
  useEffect(() => { if (state.ok) { if (pw) setSaved({ id: loginId, pw }); setPw(""); } }, [state.ok]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <form onSubmit={submitWith(action)} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div><label className="label">Login ID</label><input name="portalUsername" value={loginId} onChange={(e) => setLoginId(e.target.value.toLowerCase())} required maxLength={60} className="input" autoCapitalize="none" /></div>
        <div>
          <label className="label">{hasPassword ? "New password (leave empty to keep)" : "Password"}</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input name="portalPassword" type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} minLength={hasPassword ? undefined : 8} required={!hasPassword} maxLength={200} className="input pr-10 font-mono" autoComplete="new-password" />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            </div>
            <button type="button" onClick={() => setPw(randomPassword())} className="btn btn-secondary px-3" title="Generate password"><RefreshCw className="size-4" /></button>
          </div>
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" name="portalActive" defaultChecked={active || !hasPassword} className="size-4 accent-fuchsia-500" /> Portal access enabled
      </label>
      {state.error && <p className="text-sm text-red-300">{state.error}</p>}
      {saved && state.ok && (
        <div className="animate-pop rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
          <p className="font-semibold">Share these login details with the client:</p>
          <p className="mt-1 font-mono">Login ID: {saved.id}<br />Password: {saved.pw}</p>
          <p className="mt-1 text-xs opacity-80">They sign in at /login and only see their own events (read-only).</p>
        </div>
      )}
      {state.ok && !saved && <p className="animate-pop text-sm text-emerald-300">Saved.</p>}
      <button className="btn btn-secondary btn-sm" disabled={pending}>{pending ? <Loader2 className="size-3.5 animate-spin" /> : state.ok ? <Check className="size-3.5 text-emerald-400" /> : <KeyRound className="size-3.5" />}Save portal access</button>
    </form>
  );
}
