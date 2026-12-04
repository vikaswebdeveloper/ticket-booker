import "server-only";
import { headers } from "next/headers";

/**
 * Simple in-memory sliding-window rate limiter (per server instance).
 * Good protection for a single server; for multiple servers use a shared store (e.g. Redis/Upstash).
 */
const buckets = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 50_000) for (const [k, v] of buckets) if (!v.length || now - v[v.length - 1] > windowMs) buckets.delete(k);
  return { ok: true, retryAfter: 0 };
}

/**
 * Client IP for rate limiting. Uses X-Real-IP (set by Vercel / nginx), otherwise the LAST
 * X-Forwarded-For entry, which is appended by our own proxy. The first entries can be faked
 * by the visitor, so they are never used.
 */
export async function clientIp() {
  const h = await headers();
  const real = h.get("x-real-ip")?.trim();
  const hops = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  return (real || hops[hops.length - 1] || "unknown").slice(0, 64);
}

export async function limitByIp(action: string, limit: number, windowMs: number) {
  return rateLimit(`${action}:${await clientIp()}`, limit, windowMs);
}
