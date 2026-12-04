"use client";
import { submitWith } from "@/lib/submit";
import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Eye, EyeOff, KeyRound, Loader2, RefreshCw, UserPlus } from "lucide-react";
import { createStaff, resetStaffPassword, updateStaffEvents, type StaffState } from "./actions";
import { cn } from "@/lib/utils";

type Ev = { id: string; title: string };

function randomPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => chars[n % chars.length]).join("");
}

export function EventPicker({ events, defaultAll = true, defaultIds = [] }: { events: Ev[]; defaultAll?: boolean; defaultIds?: string[] }) {
  const [all, setAll] = useState(defaultAll);
  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" name="allEvents" checked={all} onChange={(e) => setAll(e.target.checked)} className="size-4 accent-fuchsia-500" />
        All events (current and future)
      </label>
      {!all && (
        <div className="animate-fade-up max-h-48 space-y-1 overflow-y-auto rounded-xl border border-white/10 p-2">
          {events.length === 0 && <p className="p-2 text-sm text-slate-500">No events yet.</p>}
          {events.map((e) => (
            <label key={e.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-300 hover:bg-white/5">
              <input type="checkbox" name="eventIds" value={e.id} defaultChecked={defaultIds.includes(e.id)} className="size-4 accent-fuchsia-500" />
              <span className="truncate">{e.title}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export function CreateStaffForm({ events }: { events: Ev[] }) {
  const [state, action, pending] = useActionState<StaffState, FormData>(createStaff, {});
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(true);
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null);
  const ref = useRef<HTMLFormElement>(null);
  const last = useRef({ username: "", password: "" });

  useEffect(() => {
    if (state.ok) {
      setCreated({ ...last.current });
      ref.current?.reset();
      setPw("");
    }
  }, [state.ok]);

  return (
    <form ref={ref} onSubmit={submitWith((fd) => { last.current = { username: String(fd.get("username")).toLowerCase(), password: String(fd.get("password")) }; setCreated(null); action(fd); })} className="card space-y-4 p-5">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><UserPlus className="size-5 text-fuchsia-300" />New scanner account</h2>
      <div><label className="label">Staff name *</label><input name="name" className="input" placeholder="e.g. Rahul - Gate 1" required /></div>
      <div><label className="label">User ID *</label><input name="username" className="input lowercase" placeholder="e.g. gate1" required autoCapitalize="none" /></div>
      <div>
        <label className="label">Password *</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input name="password" type={show ? "text" : "password"} className="input pr-10 font-mono" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} maxLength={200} />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white" onClick={() => setShow(!show)}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
          </div>
          <button type="button" className="btn btn-secondary px-3" title="Generate password" onClick={() => setPw(randomPassword())}><RefreshCw className="size-4" /></button>
        </div>
      </div>
      <div><label className="label">Can scan</label><EventPicker events={events} /></div>
      {state.error && <p className="animate-pop rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{state.error}</p>}
      {created && state.ok && (
        <div className="animate-pop rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
          <p className="font-semibold">Account created - share these login details:</p>
          <p className="mt-1 font-mono">ID: {created.username}<br />Password: {created.password}</p>
          <p className="mt-1 text-xs opacity-80">Login page: /login (they will only see the scanner)</p>
        </div>
      )}
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}Create account</button>
    </form>
  );
}

export function StaffEventsForm({ id, events, allEvents, eventIds }: { id: string; events: Ev[]; allEvents: boolean; eventIds: string[] }) {
  const [state, action, pending] = useActionState<StaffState, FormData>(updateStaffEvents.bind(null, id), {});
  return (
    <form onSubmit={submitWith(action)} className="space-y-3">
      <EventPicker events={events} defaultAll={allEvents} defaultIds={eventIds} />
      {state.error && <p className="text-sm text-red-300">{state.error}</p>}
      <button className="btn btn-secondary btn-sm" disabled={pending}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : state.ok ? <Check className="size-3.5 text-emerald-400" /> : null}Save events
      </button>
    </form>
  );
}

export function ResetPasswordForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<StaffState, FormData>(resetStaffPassword.bind(null, id), {});
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  return (
    <form onSubmit={submitWith(action)} className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input name="password" type={show ? "text" : "password"} className="input py-2 pr-10 font-mono" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} maxLength={200} required />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
        </div>
        <button type="button" className="btn btn-secondary px-3" title="Generate" onClick={() => setPw(randomPassword())}><RefreshCw className="size-4" /></button>
      </div>
      {state.error && <p className="text-sm text-red-300">{state.error}</p>}
      {state.ok && <p className="animate-pop text-sm text-emerald-300">Password updated.</p>}
      <button className={cn("btn btn-secondary btn-sm")} disabled={pending}>{pending ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}Set password</button>
    </form>
  );
}
