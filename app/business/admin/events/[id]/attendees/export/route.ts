import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { slugify } from "@/lib/utils";

// Quote every cell and neutralise spreadsheet formulas (CSV injection: =, +, -, @, tab, CR)
const esc = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getOwner())) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const event = await db.event.findUnique({ where: { id } });
  if (!event) return new Response("Not found", { status: 404 });
  const tickets = await db.ticket.findMany({ where: { eventId: id }, orderBy: { createdAt: "asc" }, include: { booking: true, ticketType: true } });

  const rows = [
    ["Name", "Email", "Phone", "Ticket type", "Paid (₹)", "Ticket code", "Booking status", "Booked at", "Checked in at", "Checked in by", "Cancelled at"],
    ...tickets.map((t) => [
      t.booking.name, t.booking.email, t.booking.phone, t.ticketType.name, (t.pricePaise / 100).toFixed(2), t.code, t.booking.status,
      t.createdAt.toISOString(), t.checkedInAt?.toISOString() ?? "", t.checkedInBy ?? "", t.cancelledAt?.toISOString() ?? "",
    ]),
  ];
  const csv = rows.map((r) => r.map(esc).join(",")).join("\n");
  return new Response("﻿" + csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="${slugify(event.title)}-attendees.csv"` },
  });
}
