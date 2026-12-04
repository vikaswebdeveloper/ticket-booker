"use client";
import { Select } from "@/components/ui/select";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, CloudOff, Keyboard, Loader2, RefreshCw, RotateCcw, Wifi, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { getManifest, getQueue, hashCode, saveManifest, setQueue, type Manifest } from "@/lib/offline-scan";

type Result = {
  status: "ok" | "already" | "invalid" | "wrong_event";
  message: string;
  code?: string; name?: string; email?: string; ticketType?: string; event?: string; checkedInAt?: string; offline?: boolean;
};

const ago = (iso?: string) => {
  if (!iso) return "never";
  const m = Math.round((Date.now() - +new Date(iso)) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};
type Html5QrcodeT = import("html5-qrcode").Html5Qrcode;

const styles = {
  ok: { box: "border-emerald-500/50 bg-emerald-500/10", icon: CheckCircle2, color: "text-emerald-400", title: "Valid - checked in" },
  already: { box: "border-amber-500/50 bg-amber-500/10", icon: AlertTriangle, color: "text-amber-400", title: "Already used" },
  wrong_event: { box: "border-orange-500/50 bg-orange-500/10", icon: AlertTriangle, color: "text-orange-400", title: "Wrong event" },
  invalid: { box: "border-red-500/50 bg-red-500/10", icon: XCircle, color: "text-red-400", title: "Invalid ticket" },
};

function beep(ok: boolean) {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = ok ? 880 : 220;
    o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    o.start(); o.stop(ctx.currentTime + (ok ? 0.12 : 0.35));
  } catch {}
  if (navigator.vibrate) navigator.vibrate(ok ? 80 : [120, 60, 120]);
}

export function Scanner({ events, defaultEvent, lockToList }: { events: { id: string; title: string }[]; defaultEvent?: string; lockToList?: boolean }) {
  const [eventId, setEventId] = useState(defaultEvent ?? "");
  const [running, setRunning] = useState(false);
  const [camError, setCamError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState("");
  const [count, setCount] = useState(0);
  const scanner = useRef<Html5QrcodeT | null>(null);
  const lock = useRef(false);
  const eventRef = useRef(eventId);
  eventRef.current = eventId;

  // ---------- offline support ----------
  const [online, setOnline] = useState(true);
  const [manifest, setManifestState] = useState<Manifest | null>(null);
  const [queued, setQueued] = useState(0);
  const [syncNote, setSyncNote] = useState("");
  const [, tick] = useState(0);

  const refreshManifest = useCallback(async (id = eventRef.current) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/scanner/manifest?event=${encodeURIComponent(id)}`, { cache: "no-store" });
      if (!res.ok) return;
      const m: Manifest = await res.json();
      // keep scans made offline that the server doesn't know about yet
      const pendingHashes = new Set(await Promise.all(getQueue().filter((q) => q.eventId === id).map((q) => hashCode(q.code))));
      m.tickets = m.tickets.map((t) => (pendingHashes.has(t.h) && t.s === "ok" ? { ...t, s: "in" } : t));
      saveManifest(m);
      if (eventRef.current === id) setManifestState(m);
    } catch {}
  }, []);

  const syncQueue = useCallback(async () => {
    const q = getQueue();
    if (!q.length || !navigator.onLine) return;
    let dupes = 0, invalid = 0;
    const left = [];
    for (const item of q) {
      try {
        const res = await fetch("/api/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(item) });
        if (res.status >= 500 || res.status === 429) { left.push(item); continue; }
        const d = await res.json().catch(() => ({}));
        if (d.status === "already") dupes++;
        if (d.status === "invalid" || d.status === "wrong_event") invalid++;
      } catch { left.push(item); }
    }
    setQueue(left);
    setQueued(left.length);
    if (q.length !== left.length) setSyncNote(`Synced ${q.length - left.length} offline scan${q.length - left.length > 1 ? "s" : ""}${dupes ? ` · ⚠ ${dupes} were also scanned at another gate` : ""}${invalid ? ` · ⚠ ${invalid} were for cancelled or invalid tickets` : ""}`);
  }, []);

  useEffect(() => {
    const up = () => { setOnline(navigator.onLine); if (navigator.onLine) { syncQueue(); refreshManifest(); } };
    up();
    setQueued(getQueue().length);
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    const iv = setInterval(() => { tick((n) => n + 1); if (navigator.onLine) { syncQueue(); refreshManifest(); } }, 60000);
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", up); clearInterval(iv); };
  }, [syncQueue, refreshManifest]);

  useEffect(() => {
    setManifestState(eventId ? getManifest(eventId) : null);
    if (eventId && navigator.onLine) refreshManifest(eventId);
  }, [eventId, refreshManifest]);

  /** Check a code against the downloaded list (no internet). */
  const verifyOffline = async (raw: string): Promise<Result> => {
    const id = eventRef.current;
    const m = id ? getManifest(id) : null;
    if (!m) return { status: "invalid", message: id ? "No offline list for this event yet - connect once to download it." : "Select an event to scan offline." };
    const code = raw.trim().toUpperCase();
    const h = await hashCode(code);
    const e = m.tickets.find((t) => t.h === h);
    if (!e) return { status: "invalid", message: "Not a valid ticket for this event (it may be cancelled or refunded). If it was booked in the last minute, check again when back online.", code, offline: true };
    if (e.s === "in") return { status: "already", message: "Already checked in", code, name: e.n, ticketType: e.t, checkedInAt: e.at, offline: true };
    const now = new Date().toISOString();
    e.s = "in"; e.at = now;
    saveManifest(m); setManifestState({ ...m });
    const q = [...getQueue(), { code, eventId: id, scannedAt: now }];
    setQueue(q); setQueued(q.length);
    return { status: "ok", message: "Welcome in! (saved offline - will sync)", code, name: e.n, ticketType: e.t, event: m.title, offline: true };
  };

  const verify = useCallback(async (code: string) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    let data: Result;
    try {
      if (!navigator.onLine) throw new Error("offline");
      const res = await fetch("/api/checkin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, eventId: eventRef.current || undefined }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.status >= 500) throw new Error("server");
      data = res.status === 401 ? { status: "invalid", message: "Session expired - please log in again." } : await res.json();
      setOnline(true);
    } catch {
      setOnline(false);
      data = await verifyOffline(code); // network down → use the offline list
    }
    setResult(data);
    beep(data.status === "ok");
    if (data.status === "ok") setCount((c) => c + 1);
    setBusy(false);
    try { scanner.current?.pause(true); } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    setResult(null);
    setManual("");
    lock.current = false;
    try { scanner.current?.resume(); } catch {}
  };

  const start = async () => {
    setCamError("");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const s = new Html5Qrcode("qr-reader", { verbose: false });
      scanner.current = s;
      await s.start({ facingMode: "environment" }, { fps: 12, qrbox: (w, h) => { const m = Math.floor(Math.min(w, h) * 0.7); return { width: m, height: m }; } },
        (text) => verify(text), () => {});
      setRunning(true);
    } catch (e) {
      setCamError(e instanceof Error ? e.message : "Could not access the camera. Allow camera permission, and make sure the site is opened over HTTPS or localhost.");
      scanner.current = null;
    }
  };

  const stop = async () => {
    try { await scanner.current?.stop(); scanner.current?.clear(); } catch {}
    scanner.current = null;
    setRunning(false);
  };

  useEffect(() => () => { scanner.current?.stop().catch(() => {}); }, []);

  const st = result ? styles[result.status] : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div className="card flex flex-wrap items-center gap-3 p-4">
          <label className="text-sm text-slate-400">Event</label>
          <Select className="max-w-sm flex-1" value={eventId} onChange={setEventId} ariaLabel="Event"
            options={[{ value: "", label: lockToList ? "Any of my events" : "Any event" }, ...events.map((e) => ({ value: e.id, label: e.title }))]} />
          <span className="ml-auto text-sm text-slate-400">Checked in this session: <b className="text-white">{count}</b></span>
        </div>

        <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-2.5 text-sm", online ? "border-emerald-500/25 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/10")}>
          <span className={cn("flex items-center gap-2 font-semibold", online ? "text-emerald-300" : "text-amber-300")}>
            {online ? <Wifi className="size-4" /> : <CloudOff className="size-4" />}{online ? "Online" : "Offline mode"}
          </span>
          <span className="text-slate-400">
            {eventId
              ? manifest ? <>Offline list: <b className="text-slate-200">{manifest.tickets.length}</b> tickets · updated {ago(manifest.generatedAt)}</> : "Offline list not downloaded yet"
              : "Choose an event to enable offline scanning"}
          </span>
          {queued > 0 && <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-200">{queued} scan{queued > 1 ? "s" : ""} waiting to sync</span>}
          {eventId && online && <button type="button" onClick={() => { refreshManifest(); syncQueue(); }} className="ml-auto flex items-center gap-1 text-xs text-slate-400 hover:text-white"><RefreshCw className="size-3.5" />Refresh</button>}
          {syncNote && <span className="w-full text-xs text-slate-400">{syncNote}</span>}
        </div>

        <div className="card relative overflow-hidden p-0">
          <div id="qr-reader" className="aspect-square w-full bg-black sm:aspect-video [&_video]:!h-full [&_video]:!w-full [&_video]:object-cover" />
          {!running && (
            <div className="absolute inset-0 grid place-items-center bg-ink-900/95 p-6 text-center">
              <div>
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-violet-600/30 to-pink-500/30 ring-1 ring-white/10"><Camera className="size-8 text-fuchsia-300" /></span>
                <p className="mt-4 font-semibold text-white">Camera is off</p>
                <p className="mt-1 text-sm text-slate-400">Start the camera and point it at a ticket QR code.</p>
                <button onClick={start} className="btn btn-primary mt-5"><Camera className="size-4" />Start scanning</button>
                {camError && <p className="mx-auto mt-4 max-w-sm text-sm text-red-300">{camError}</p>}
              </div>
            </div>
          )}
          {result && st && (
            <div className={cn("absolute inset-0 grid place-items-center p-6 backdrop-blur-md", result.status === "ok" ? "bg-emerald-950/80" : result.status === "invalid" ? "bg-red-950/80" : "bg-amber-950/80")}>
              <div className="text-center [--color-emerald-400:#34d399] [--color-amber-400:#fbbf24] [--color-red-400:#f87171] [--color-orange-400:#fb923c]">
                <st.icon className={cn("animate-pop mx-auto size-20", st.color)} />
                <p className="mt-3 font-display text-3xl font-bold text-snow">{st.title}</p>
                {result.name && <p className="mt-1 text-lg text-snow/90">{result.name} · {result.ticketType}</p>}
                <button onClick={next} className="btn mt-6 border border-white/30 bg-white/15 text-snow hover:bg-white/25"><RotateCcw className="size-4" />Scan next</button>
              </div>
            </div>
          )}
        </div>
        {running && <button onClick={stop} className="btn btn-ghost"><CameraOff className="size-4" />Stop camera</button>}
      </div>

      <div className="space-y-4">
        <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { lock.current = false; verify(manual.trim()); } }}>
          <p className="flex items-center gap-2 font-semibold text-white"><Keyboard className="size-4 text-fuchsia-300" />Manual entry</p>
          <input className="input font-mono uppercase" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="TKT-XXXXX-XXXXX" />
          <button className="btn btn-secondary w-full" disabled={busy || !manual.trim()}>{busy && <Loader2 className="size-4 animate-spin" />}Verify ticket</button>
        </form>

        <div className={cn("card p-5", st?.box)}>
          <p className="text-sm font-semibold text-slate-400">Last result</p>
          {!result ? (
            <p className="mt-3 text-sm text-slate-500">Nothing scanned yet.</p>
          ) : (
            <div className="mt-3 space-y-3">
              <p className={cn("flex items-center gap-2 font-display text-xl font-bold", st?.color)}>{st && <st.icon className="size-6" />}{st?.title}</p>
              <p className="text-sm text-slate-300">{result.message}</p>
              {result.name && (
                <dl className="grid grid-cols-[90px_1fr] gap-y-1.5 text-sm">
                  <dt className="text-slate-500">Name</dt><dd className="text-white">{result.name}</dd>
                  <dt className="text-slate-500">Email</dt><dd className="truncate text-white">{result.email}</dd>
                  <dt className="text-slate-500">Ticket</dt><dd className="text-white">{result.ticketType}</dd>
                  <dt className="text-slate-500">Event</dt><dd className="text-white">{result.event}</dd>
                  <dt className="text-slate-500">Code</dt><dd className="font-mono text-white">{result.code}</dd>
                  {result.checkedInAt && <><dt className="text-slate-500">First scan</dt><dd className="text-white">{new Date(result.checkedInAt).toLocaleString("en-IN")}</dd></>}
                </dl>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
