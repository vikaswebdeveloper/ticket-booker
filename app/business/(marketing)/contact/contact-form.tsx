"use client";
import { submitWith } from "@/lib/submit";
import { useActionState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { sendContact, type ContactState } from "./actions";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, {});

  if (state.ok) {
    return (
      <div className="card animate-pop flex flex-col items-center p-12 text-center">
        <span className="animate-pulse-ring grid size-16 place-items-center rounded-full bg-emerald-500/15"><CheckCircle2 className="size-8 text-emerald-400" /></span>
        <h3 className="mt-5 font-display text-2xl font-bold text-white">Message received!</h3>
        <p className="mt-2 text-slate-400">Thanks for reaching out. We&apos;ll get back to you within one business day.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submitWith(action)} className="card space-y-5 p-6 sm:p-8">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Full name *</label><input id="name" name="name" className="input" placeholder="Your name" required maxLength={100} /></div>
        <div><label className="label" htmlFor="email">Email *</label><input id="email" name="email" type="email" className="input" placeholder="you@company.com" required maxLength={254} /></div>
        <div><label className="label" htmlFor="phone">Phone</label><input id="phone" name="phone" className="input" placeholder="+91" /></div>
        <div><label className="label" htmlFor="company">Organization</label><input id="company" name="company" className="input" placeholder="Company / club / college" /></div>
      </div>
      <div>
        <label className="label" htmlFor="message">Tell us about your event *</label>
        <textarea id="message" name="message" rows={5} className="input resize-none" required maxLength={5000}
          placeholder="Event name, expected date, venue, number of guests, ticket types & prices..." />
      </div>
      {state.error && <p className="rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{state.error}</p>}
      <button className="btn btn-primary w-full py-3" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send message
      </button>
    </form>
  );
}
