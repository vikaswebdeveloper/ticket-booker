"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Ticket, TicketX, X } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Live = {
  version: string;
  lastBooking: { id: string; name: string; quantity: number; total: number; event: string } | null;
  lastCancel: { id: string; name: string; event: string } | null;
};
type Toast = { key: string; icon: "booking" | "cancel"; title: string; text: string; href: string };

const POLL_MS = 4000;
const inr = (n: number) => (n === 0 ? "Free" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n));

/** Is the owner in the middle of typing/choosing? Then don't refresh under their hands. */
const busyEditing = () => {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (el.matches("input:not([type=checkbox]):not([type=radio]), textarea, [contenteditable=true]") || el.getAttribute("aria-expanded") === "true");
};

/**
 * Keeps every owner page up to date by itself. The server PUSHES a tiny "what changed?" fingerprint over
 * Server-Sent Events (`<endpoint>/stream`); when it changes the page data is re-fetched (router.refresh -
 * no reload, scroll and form state kept). If the stream can't be used, it falls back to polling.
 */
export function LiveUpdates({ endpoint = "/api/admin/live", toasts: showToasts = true }: { endpoint?: string; toasts?: boolean }) {
  const router = useRouter();
  const last = useRef<Live | null>(null);
  const pending = useRef(false);
  const stopped = useRef(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const pushToast = (t: Toast) => {
    setToasts((ts) => [...ts.filter((x) => x.key !== t.key), t].slice(-3));
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.key !== t.key)), 7000);
  };

  const applyRefresh = useCallback(() => {
    if (busyEditing()) { pending.current = true; return; }
    pending.current = false;
    router.refresh();
  }, [router]);

  const handle = useCallback((data: Live) => {
      const prev = last.current;
      last.current = data;
      if (!prev) return;
      if (showToasts && data.lastBooking && data.lastBooking.id !== prev.lastBooking?.id) {
        pushToast({ key: "b" + data.lastBooking.id, icon: "booking", title: "New booking", text: `${data.lastBooking.name} · ${data.lastBooking.quantity} ticket${data.lastBooking.quantity > 1 ? "s" : ""} · ${inr(data.lastBooking.total)} · ${data.lastBooking.event}`, href: "/business/admin/orders" });
      }
      if (showToasts && data.lastCancel && data.lastCancel.id !== prev.lastCancel?.id) {
        pushToast({ key: "c" + data.lastCancel.id, icon: "cancel", title: "Cancellation request", text: `${data.lastCancel.name} · ${data.lastCancel.event}`, href: "/business/admin/cancellations" });
      }
      if (data.version !== prev.version) applyRefresh();
  }, [applyRefresh, showToasts]);

  /** Fallback: ask once (used when the stream is unavailable). */
  const poll = useCallback(async () => {
    if (stopped.current || document.visibilityState !== "visible") return;
    try {
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as Live & { signedOut?: boolean };
      if (data.signedOut) { stopped.current = true; return; } // logged out / session ended: stop
      handle(data);
    } catch {}
  }, [endpoint, handle]);

  useEffect(() => {
    let es: EventSource | null = null;
    let iv: ReturnType<typeof setInterval> | null = null;
    let failures = 0;
    const startPolling = () => { if (!iv) { poll(); iv = setInterval(poll, POLL_MS); } };
    const open = () => {
      if (stopped.current || es || iv || document.visibilityState !== "visible" || typeof EventSource === "undefined") {
        if (typeof EventSource === "undefined") startPolling();
        return;
      }
      es = new EventSource(`${endpoint}/stream`);
      es.addEventListener("change", (e) => { failures = 0; try { handle(JSON.parse((e as MessageEvent).data)); } catch {} });
      es.addEventListener("signedout", () => { stopped.current = true; close(); });
      es.onerror = () => {
        // closed for good (e.g. 204 = signed out) or keeps failing: check once / switch to polling
        if (es?.readyState === EventSource.CLOSED || ++failures >= 3) { close(); poll().then(() => { if (!stopped.current) startPolling(); }); }
      };
    };
    const close = () => { es?.close(); es = null; };
    open();
    const onVisible = () => {
      if (document.visibilityState === "visible") { if (iv) poll(); else open(); }
      else close(); // no stream while the tab is hidden
    };
    const onFocusOut = () => setTimeout(() => { if (pending.current && !busyEditing()) applyRefresh(); }, 50);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      close();
      if (iv) clearInterval(iv);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, [endpoint, handle, poll, applyRefresh]);

  return (
    <>
      {/* toasts */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[min(92vw,22rem)] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.key} className="animate-pop pointer-events-auto flex items-start gap-3 rounded-2xl border border-white/10 bg-ink-800 p-3.5 shadow-2xl shadow-black/40">
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", t.icon === "booking" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300")}>
              {t.icon === "booking" ? <Ticket className="size-4" /> : <TicketX className="size-4" />}
            </span>
            <Link href={t.href} className="min-w-0 flex-1" onClick={() => setToasts((ts) => ts.filter((x) => x.key !== t.key))}>
              <p className="flex items-center gap-1.5 text-sm font-semibold text-white"><BellRing className="size-3.5 text-fuchsia-300" />{t.title}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{t.text}</p>
            </Link>
            <button type="button" aria-label="Dismiss" onClick={() => setToasts((ts) => ts.filter((x) => x.key !== t.key))} className="text-slate-500 hover:text-white"><X className="size-4" /></button>
          </div>
        ))}
      </div>
    </>
  );
}
