import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { getScanAccess } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * Offline list for the scanner: every ticket of one event, with the code stored only as a
 * SHA-256 hash (the device can verify a scanned code but can't read or print codes from the list).
 */
export async function GET(req: Request) {
  const access = await getScanAccess();
  if (!access) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!rateLimit(`manifest:${access.userId ?? "owner"}`, 30, 60 * 1000).ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const eventId = new URL(req.url).searchParams.get("event")?.slice(0, 40) ?? "";
  if (access.eventIds !== "all" && !access.eventIds.includes(eventId)) return NextResponse.json({ error: "Not assigned to this event" }, { status: 403 });
  const event = await db.event.findUnique({ where: { id: eventId }, select: { id: true, title: true } });
  if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  // Only VALID tickets go to the device: refunded / cancelled tickets are never in the scanning list
  const tickets = await db.ticket.findMany({
    where: { eventId, cancelledAt: null, booking: { status: "CONFIRMED" }, event: { status: { not: "CANCELLED" } } },
    select: { code: true, checkedInAt: true, ticketType: { select: { name: true } }, booking: { select: { name: true } } },
  });
  const list = tickets.map((t) => ({
    h: createHash("sha256").update(t.code).digest("hex"),
    n: t.booking.name,
    t: t.ticketType.name,
    s: t.checkedInAt ? "in" : "ok",
    at: t.checkedInAt?.toISOString(),
  }));
  return NextResponse.json({ eventId: event.id, title: event.title, generatedAt: new Date().toISOString(), tickets: list }, { headers: { "Cache-Control": "no-store" } });
}
