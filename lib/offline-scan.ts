"use client";
/** Device-side storage for offline scanning (ticket list per event + queue of scans to sync). */
export type Entry = { h: string; n: string; t: string; s: "ok" | "in"; at?: string }; // only valid tickets are ever downloaded
export type Manifest = { eventId: string; title: string; generatedAt: string; tickets: Entry[] };
export type Queued = { code: string; eventId: string; scannedAt: string };

const MKEY = (id: string) => `scan-manifest:${id}`;
const QKEY = "scan-queue";
const read = <T,>(k: string, fallback: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export const getManifest = (eventId: string) => read<Manifest | null>(MKEY(eventId), null);
export const saveManifest = (m: Manifest) => write(MKEY(m.eventId), m);
export const getQueue = () => read<Queued[]>(QKEY, []);
export const setQueue = (q: Queued[]) => write(QKEY, q);

export async function hashCode(code: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Wipe everything this device stored for scanning (called on logout). */
export function clearOfflineData() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("scan-")).forEach((k) => localStorage.removeItem(k));
    navigator.serviceWorker?.controller?.postMessage("clear");
  } catch {}
}
