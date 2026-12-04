import "server-only";
import { db } from "./db";

/** Who an audience means: ticket holders with at least one valid ticket (optionally not yet arrived / of one type). */
export async function audienceRecipients(eventId: string, audience: string) {
  const typeId = audience.startsWith("TYPE:") ? audience.slice(5) : null;
  const tickets = await db.ticket.findMany({
    where: {
      eventId, cancelledAt: null, booking: { status: "CONFIRMED" },
      ...(audience === "NOT_ARRIVED" && { checkedInAt: null }),
      ...(typeId && { ticketTypeId: typeId }),
    },
    select: { booking: { select: { name: true, email: true } } },
  });
  const byEmail = new Map<string, string>();
  for (const t of tickets) if (!byEmail.has(t.booking.email)) byEmail.set(t.booking.email, t.booking.name);
  return [...byEmail].map(([email, name]) => ({ email, name }));
}

/** How many people each audience reaches (shown before sending). */
export async function audienceCounts(eventId: string, typeIds: string[]) {
  const [all, notArrived, ...types] = await Promise.all([
    audienceRecipients(eventId, "ALL"), audienceRecipients(eventId, "NOT_ARRIVED"), ...typeIds.map((id) => audienceRecipients(eventId, `TYPE:${id}`)),
  ]);
  return { ALL: all.length, NOT_ARRIVED: notArrived.length, ...Object.fromEntries(typeIds.map((id, i) => [`TYPE:${id}`, types[i].length])) } as Record<string, number>;
}
