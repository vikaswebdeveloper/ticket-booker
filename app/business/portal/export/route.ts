import { db } from "@/lib/db";
import { getClientSession } from "@/lib/session";
import { slugify } from "@/lib/utils";
import { csvResponse, toCsv } from "@/lib/csv";

export async function GET(req: Request) {
  const client = await getClientSession();
  if (!client) return new Response("Unauthorized", { status: 401 });
  const eventId = new URL(req.url).searchParams.get("event") ?? "";
  const event = await db.event.findFirst({ where: { id: eventId, clientId: client.id } }); // only their own event
  if (!event) return new Response("Not found", { status: 404 });
  const tickets = await db.ticket.findMany({ where: { eventId, booking: { status: { in: ["CONFIRMED", "REFUNDED", "CANCELLED"] } } }, orderBy: { createdAt: "asc" }, include: { booking: true, ticketType: true } });
  return csvResponse(
    toCsv([
      ["Name", "Email", "Phone", "Ticket type", "Paid (INR)", "Ticket code", "Booked at", "Checked in at", "Cancelled at"],
      ...tickets.map((t) => [t.booking.name, t.booking.email, t.booking.phone, t.ticketType.name, (t.pricePaise / 100).toFixed(2), t.code, t.createdAt.toISOString(), t.checkedInAt?.toISOString() ?? "", t.cancelledAt?.toISOString() ?? ""]),
    ]),
    `${slugify(event.title)}-attendees.csv`,
  );
}
