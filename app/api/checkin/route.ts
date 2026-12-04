import { notifyLiveChange } from "@/lib/live";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getScanAccess } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  // CSRF: only accept requests coming from our own pages
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const access = await getScanAccess();
  if (!access) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!rateLimit(`checkin:${access.userId ?? "owner"}`, 180, 60 * 1000).ok) return NextResponse.json({ status: "invalid", message: "Too many scans - slow down." }, { status: 429 });
  const { code, eventId, scannedAt } = (await req.json().catch(() => ({}))) as { code?: string; eventId?: string; scannedAt?: string };
  // Offline scans are synced later with the time they actually happened (accepted if within the last 48h)
  const offlineAt = scannedAt ? new Date(scannedAt) : null;
  const when = offlineAt && !isNaN(+offlineAt) && offlineAt <= new Date() && Date.now() - +offlineAt < 48 * 3600 * 1000 ? offlineAt : null;
  const clean = String(code || "").trim().toUpperCase().slice(0, 40);
  if (!clean) return NextResponse.json({ status: "invalid", message: "No code provided" });

  const ticket = await db.ticket.findUnique({ where: { code: clean }, include: { booking: true, ticketType: true, event: true } });
  if (!ticket) return NextResponse.json({ status: "invalid", message: "Ticket not found", code: clean });

  // Staff can only check in tickets for events assigned to them
  if (access.eventIds !== "all" && !access.eventIds.includes(ticket.eventId)) {
    return NextResponse.json({ status: "wrong_event", message: "This ticket is for an event you are not assigned to.", code: ticket.code });
  }

  if (ticket.cancelledAt || ticket.booking.status !== "CONFIRMED") {
    return NextResponse.json({ status: "invalid", message: "This ticket was cancelled/refunded and is no longer valid.", code: ticket.code, name: ticket.booking.name, event: ticket.event.title });
  }

  const info = {
    code: ticket.code,
    name: ticket.booking.name,
    email: ticket.booking.email,
    ticketType: ticket.ticketType.name,
    event: ticket.event.title,
  };
  if (eventId && ticket.eventId !== eventId) {
    return NextResponse.json({ status: "wrong_event", message: `This ticket is for "${ticket.event.title}"`, ...info });
  }
  // Atomic: only the first scan wins
  const res = await db.ticket.updateMany({
    where: { id: ticket.id, checkedInAt: null },
    data: { checkedInAt: when ?? new Date(), checkedInBy: when ? `${access.name} (offline)` : access.name },
  });
  if (res.count === 0) {
    const fresh = await db.ticket.findUnique({ where: { id: ticket.id } });
    return NextResponse.json({
      status: "already",
      message: `Already checked in${fresh?.checkedInBy ? ` by ${fresh.checkedInBy}` : ""}`,
      checkedInAt: fresh?.checkedInAt,
      ...info,
    });
  }
  notifyLiveChange(); // dashboards show the check-in at once
  return NextResponse.json({ status: "ok", message: "Welcome in!", ...info });
}
