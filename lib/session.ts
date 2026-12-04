import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "./auth";
import { db } from "./db";

export async function getSession() {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/** Returns the session only if it belongs to the owner (full admin access). */
export async function getOwner() {
  const s = await getSession();
  return s?.role === "owner" ? s : null;
}

/**
 * Who is allowed to scan: the owner (all events) or an ACTIVE scanner staff account
 * (all events or only its assigned ones). Re-checked against the DB on every call, so
 * disabling an account takes effect immediately.
 */
export async function getScanAccess(): Promise<{ name: string; userId: string | null; eventIds: string[] | "all" } | null> {
  const s = await getSession();
  if (!s) return null;
  if (s.role === "owner") return { name: "Owner", userId: null, eventIds: "all" };
  const u = await db.scannerUser.findUnique({ where: { id: s.sub }, include: { events: { select: { id: true } } } });
  if (!u || !u.active || u.tokenVersion !== (s.ver ?? 0)) return null; // disabled or password changed → old sessions die
  return { name: u.name, userId: u.id, eventIds: u.allEvents ? "all" : u.events.map((e) => e.id) };
}

/** Logged-in client (organizer) for the read-only portal. Re-checked against the DB on every call. */
export async function getClientSession() {
  const s = await getSession();
  if (s?.role !== "client") return null;
  const c = await db.client.findUnique({ where: { id: s.sub } });
  if (!c || !c.portalActive || c.portalTokenVersion !== (s.ver ?? 0)) return null;
  return c;
}
