/* Offline support for the ticket scanner only.
   - App code (/_next/static) is cached so the scanner can load without internet.
   - The scanner pages (/business/scan, /business/admin/scan) are network-first with a cached fallback. */
const CACHE = "scanner-v2";
const PAGES = ["/business/scan", "/business/admin/scan"];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("message", (e) => {
  if (e.data === "clear") e.waitUntil(caches.delete(CACHE));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(req)) || fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  if (req.mode === "navigate" && PAGES.includes(url.pathname)) {
    e.respondWith(
      fetch(req)
        .then((r) => { if (r.ok && !r.redirected) caches.open(CACHE).then((c) => c.put(url.pathname, r.clone())); return r; })
        .catch(() => caches.open(CACHE).then((c) => c.match(url.pathname)).then((r) => r || new Response("Offline - open the scanner once while online first.", { status: 503, headers: { "Content-Type": "text/plain" } }))),
    );
  }
});
