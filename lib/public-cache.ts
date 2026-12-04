import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "./db";

/**
 * Cached reads for the public (customer) pages. Lists are cached for 60s and refreshed at once
 * whenever the owner changes an event (`refreshPublicEvents`). Seat availability on the event
 * page is always read fresh (`liveSeats`), so "Sold out" and seat limits are never stale.
 * Cached values come back as JSON, so dates are turned back into Date objects here.
 */
const TAG = "public-events";
const DATE_KEYS = new Set(["startDate", "endDate", "createdAt", "updatedAt", "cancelledAt", "salesStart", "salesEnd"]);

function revive<T>(value: T): T {
  if (value instanceof Date) return value; // fresh (not yet cached) results already have real dates
  if (Array.isArray(value)) return value.map(revive) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = DATE_KEYS.has(k) && typeof v === "string" ? new Date(v) : revive(v);
    return out as T;
  }
  return value;
}

/** Published events that start from 24h ago onwards (callers filter further), with price/stock per ticket type. */
const listed = unstable_cache(
  () => db.event.findMany({
    where: { status: "PUBLISHED", startDate: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
    orderBy: { startDate: "asc" },
    include: { ticketTypes: { select: { price: true, quantity: true, sold: true } } },
  }),
  ["public-listed-events"],
  { tags: [TAG], revalidate: 60 },
);
export const listedEvents = async () => revive(await listed());

/** Upcoming published events only. */
export const upcomingEvents = async () => (await listedEvents()).filter((e) => e.startDate >= new Date());

/** Cities with upcoming events and how many, busiest first. */
export async function citiesWithEvents() {
  const counts = new Map<string, number>();
  for (const e of await upcomingEvents()) counts.set(e.city, (counts.get(e.city) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** One event with everything the public page shows (client limited to public fields: no logins or payout data). */
export async function cachedEvent(slug: string) {
  const load = unstable_cache(
    () => db.event.findUnique({
      where: { slug },
      include: {
        client: { select: { name: true, company: true } },
        ticketTypes: { orderBy: [{ sortOrder: "asc" }, { price: "asc" }] },
      },
    }),
    ["public-event", slug],
    { tags: [TAG, `event:${slug}`], revalidate: 300 },
  );
  return revive(await load());
}

/** Fresh seat counts for an event (never cached). */
export const liveSeats = (eventId: string) => db.ticketType.findMany({ where: { eventId }, select: { id: true, sold: true, quantity: true } });

/** Call after the owner creates, edits, publishes, cancels or deletes an event. */
export function refreshPublicEvents() {
  revalidateTag(TAG, { expire: 0 });
}
