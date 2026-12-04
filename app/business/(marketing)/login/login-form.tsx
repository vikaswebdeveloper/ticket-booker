"use client";
import { submitWith } from "@/lib/submit";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [show, setShow] = useState(false);
  return (
    <form onSubmit={submitWith(action)} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/business/admin"} />
      <div><label className="label" htmlFor="identifier">Email or user ID</label><input id="identifier" name="identifier" className="input" required autoFocus autoCapitalize="none" autoComplete="username" /></div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} className="input pr-11" required autoComplete="current-password" maxLength={200} />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
            className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white">
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      {state.error && <p className="rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{state.error}</p>}
      <button className="btn btn-primary w-full py-3" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />} Sign in
      </button>
    </form>
  );
}
