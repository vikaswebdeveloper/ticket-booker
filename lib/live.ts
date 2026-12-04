import "server-only";
import { EventEmitter } from "events";
import { db } from "./db";
import { SESSION_COOKIE } from "./auth";

/**
 * Live updates for the owner dashboard and the client portal.
 * - `ownerFingerprint` / `clientFingerprint`: a cheap "what changed?" version string (+ latest booking/cancel for toasts).
 * - `notifyLiveChange()`: called right after bookings, check-ins and cancellation requests so open
 *   dashboards update at once (in-process; a 3s re-check in each stream covers everything else).
 * - `liveStream()`: Server-Sent Events response that pushes a new fingerprint whenever it changes.
 */
export type LiveFingerprint = {
  version: string;
  lastBooking: { id: string; name: string; quantity: number; total: number; event: string } | null;
  lastCancel: { id: string; name: string; event: string } | null;
};

const g = globalThis as unknown as { __liveBus?: EventEmitter };
const bus = g.__liveBus ?? (g.__liveBus = new EventEmitter().setMaxListeners(0));

/**
 * The session cookie of the request that opened a stream. Later checks must use THIS value: an instant
 * update can run while the server is handling someone else's request (e.g. a customer's booking), where
 * cookies() would return that other visitor's cookies.
 */
export function sessionTokenFrom(req: Request) {
  const raw = req.headers.get("cookie") ?? "";
  const hit = raw.split(/;\s*/).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return hit ? decodeURIComponent(hit.slice(SESSION_COOKIE.length + 1)) : undefined;
}

export function notifyLiveChange() {
  setTimeout(() => bus.emit("change"), 250); // after the surrounding transaction has committed
}

export async function ownerFingerprint(): Promise<LiveFingerprint> {
  const [b, t, c, m, e, cp, s, lastBooking, lastCancel, unread] = await Promise.all([
    db.booking.aggregate({ _count: true, _max: { updatedAt: true } }),
    db.ticket.aggregate({ _count: { checkedInAt: true, cancelledAt: true }, _max: { checkedInAt: true, cancelledAt: true } }),
    db.cancelRequest.aggregate({ _count: true, _max: { createdAt: true, decidedAt: true } }),
    db.contactMessage.aggregate({ _count: true, _max: { createdAt: true } }),
    db.event.aggregate({ _count: true, _max: { updatedAt: true } }),
    db.coupon.aggregate({ _count: true, _sum: { usedCount: true } }),
    db.scannerUser.aggregate({ _count: true, _max: { lastLoginAt: true } }),
    db.booking.findFirst({ where: { status: "CONFIRMED" }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, quantity: true, total: true, event: { select: { title: true } } } }),
    db.cancelRequest.findFirst({ orderBy: { createdAt: "desc" }, select: { id: true, booking: { select: { name: true, event: { select: { title: true } } } } } }),
    db.contactMessage.count({ where: { read: false } }),
  ]);
  const version = [
    b._count, b._max.updatedAt?.getTime(), t._count.checkedInAt, t._count.cancelledAt, t._max.checkedInAt?.getTime(), t._max.cancelledAt?.getTime(),
    c._count, c._max.createdAt?.getTime(), c._max.decidedAt?.getTime(), m._count, unread, e._count, e._max.updatedAt?.getTime(),
    cp._count, cp._sum.usedCount, s._count, s._max.lastLoginAt?.getTime(),
  ].join(".");
  return {
    version,
    lastBooking: lastBooking && { id: lastBooking.id.slice(0, 8), name: lastBooking.name, quantity: lastBooking.quantity, total: lastBooking.total, event: lastBooking.event.title },
    lastCancel: lastCancel && { id: lastCancel.id, name: lastCancel.booking.name, event: lastCancel.booking.event.title },
  };
}

/** Same idea for one client's portal (their events only, no toasts). */
export async function clientFingerprint(clientId: string): Promise<LiveFingerprint> {
  const ev = { event: { clientId } };
  const [b, t, e] = await Promise.all([
    db.booking.aggregate({ where: ev, _count: true, _max: { updatedAt: true } }),
    db.ticket.aggregate({ where: ev, _count: { checkedInAt: true, cancelledAt: true }, _max: { checkedInAt: true, cancelledAt: true } }),
    db.event.aggregate({ where: { clientId }, _count: true, _max: { updatedAt: true } }),
  ]);
  const version = [b._count, b._max.updatedAt?.getTime(), t._count.checkedInAt, t._count.cancelledAt, t._max.checkedInAt?.getTime(), t._max.cancelledAt?.getTime(), e._count, e._max.updatedAt?.getTime()].join(".");
  return { version, lastBooking: null, lastCancel: null };
}

/**
 * SSE stream: sends `change` with the fingerprint at start and whenever it changes; comment pings keep
 * proxies from closing it; the server closes after 5 minutes so the browser reconnects (and the login is
 * re-checked). `stillAllowed` is re-checked on every change.
 */
export function liveStream(req: Request, compute: () => Promise<LiveFingerprint>, stillAllowed: () => Promise<boolean>) {
  const enc = new TextEncoder();
  let closed = false;
  let cleanup = () => { closed = true; };
  const stream = new ReadableStream({
    async start(controller) {
      let last = "", busy = false, again = false;
      const write = (s: string) => { if (!closed) try { controller.enqueue(enc.encode(s)); } catch { close(); } };
      const check = async () => {
        if (closed) return;
        if (busy) { again = true; return; }
        busy = true;
        try {
          if (!(await stillAllowed())) { write("event: signedout\ndata: {}\n\n"); close(); return; }
          const fp = await compute();
          if (fp.version !== last) { last = fp.version; write(`event: change\ndata: ${JSON.stringify(fp)}\n\n`); }
        } catch { /* try again next tick */ }
        busy = false;
        if (again) { again = false; check(); }
      };
      const onChange = () => { check(); };
      const tick = setInterval(check, 3000);
      const ping = setInterval(() => write(": ping\n\n"), 25000);
      const stop = setTimeout(() => close(), 5 * 60 * 1000);
      function close() {
        if (closed) return;
        closed = true;
        clearInterval(tick); clearInterval(ping); clearTimeout(stop);
        bus.off("change", onChange);
        try { controller.close(); } catch {}
      }
      cleanup = close;
      bus.on("change", onChange);
      req.signal.addEventListener("abort", close);
      write("retry: 3000\n\n");
      await check();
    },
    cancel() { cleanup(); }, // browser went away: stop timers and listeners
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
