import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

const isDev = process.env.NODE_ENV !== "production";

/** Strict Content-Security-Policy with a fresh nonce per request (blocks injected scripts / XSS). */
function buildCsp(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://checkout.razorpay.com${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' https://*.razorpay.com${isDev ? " ws: http://localhost:*" : ""}`,
    "frame-src https://*.razorpay.com https://www.google.com https://maps.google.com",
    "media-src 'self' blob: mediastream:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

const PROTECTED = ["/business/admin", "/business/scan", "/business/portal", "/api/checkin"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ---- auth for private areas ----
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    const session = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const url = new URL("/business/login", req.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    // each role only sees its own area
    const home = session.role === "owner" ? "/business/admin" : session.role === "scanner" ? "/business/scan" : "/business/portal";
    const area = pathname.startsWith("/business/admin") ? "owner" : pathname.startsWith("/business/scan") || pathname.startsWith("/api/checkin") ? "scan" : "portal";
    const allowed = session.role === "owner" ? area !== "portal" : session.role === "scanner" ? area === "scan" : area === "portal";
    if (!allowed) {
      if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      return NextResponse.redirect(new URL(home, req.url));
    }
  }

  // ---- security headers ----
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const csp = buildCsp(nonce);
  const reqHeaders = new Headers(req.headers);
  reqHeaders.set("x-nonce", nonce);
  reqHeaders.set("Content-Security-Policy", csp); // Next.js reads this to nonce its own scripts

  const res = NextResponse.next({ request: { headers: reqHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  if (PROTECTED.some((p) => pathname.startsWith(p)) || pathname.startsWith("/t/") || pathname === "/business/login" || pathname === "/manage-booking") {
    res.headers.set("Cache-Control", "no-store, max-age=0");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return res;
}

export const config = {
  // everything except static files, images and the payment webhook (which verifies its own signature)
  matcher: [{ source: "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.well-known/|manifest.webmanifest|icons/|sw.js|api/razorpay/webhook).*)" }],
};
