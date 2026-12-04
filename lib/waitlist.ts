import { reportError } from "./errors";
import "server-only";
import { after } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { esc, sendMail, simpleEmail } from "./email";
import { formatDateTime } from "./utils";

const siteUrl = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/**
 * Seats became available for these ticket types → email the people at the front of each waitlist
 * (first come, first served) until the freed seats are covered. Runs after the response is sent.
 */
export function notifyWaitlistLater(ticketTypeIds: string[]) {
  const ids = [...new Set(ticketTypeIds)].filter(Boolean);
  if (!ids.length) return;
  const run = () => Promise.all(ids.map((id) => notifyWaitlist(id))).then(() => undefined).catch((e) => reportError("waitlist", e));
  try { after(run); } catch { void run(); } // outside a request (e.g. scripts) just run it
}

export async function notifyWaitlist(ticketTypeId: string, onlyEntryId?: string) {
  const tt = await db.ticketType.findUnique({ where: { id: ticketTypeId }, include: { event: true } });
  if (!tt || tt.event.status !== "PUBLISHED" || (tt.event.endDate ?? tt.event.startDate) < new Date()) return 0;
  const available = tt.quantity - tt.sold;
  if (available <= 0 && !onlyEntryId) return 0;

  const waiting = await db.waitlistEntry.findMany({
    where: { ticketTypeId, status: "WAITING", ...(onlyEntryId && { id: onlyEntryId }) },
    orderBy: { createdAt: "asc" },
  });
  // pick people in order until their requested seats cover what's free
  const pick: typeof waiting = [];
  let covered = 0;
  for (const w of waiting) {
    if (!onlyEntryId && covered >= available) break;
    pick.push(w);
    covered += w.quantity;
  }
  let sent = 0;
  for (const w of pick) {
    const claim = await db.waitlistEntry.updateMany({ where: { id: w.id, status: "WAITING" }, data: { status: "NOTIFIED", notifiedAt: new Date() } });
    if (claim.count === 0) continue;
    const url = `${siteUrl()}/e/${tt.event.slug}`;
    try {
      await sendMail({
        to: { name: w.name, address: w.email },
        subject: `Tickets available: ${tt.event.title}`,
        html: simpleEmail(
          "Good news - tickets are available!",
          `<p style="margin:0 0 12px">Hi ${esc(w.name.split(" ")[0])},</p>
           <p style="margin:0 0 12px"><b>${esc(tt.name)}</b> tickets for <b>${esc(tt.event.title)}</b> (${esc(formatDateTime(tt.event.startDate))} IST) are available again.</p>
           <p style="margin:0">Seats are first come, first served, so book soon if you still want to go.</p>`,
          { label: "Book tickets", href: url },
        ),
        text: `${tt.name} tickets for ${tt.event.title} are available again. Book here: ${url}`,
      });
      sent++;
    } catch (e) {
      void reportError("email", e, `Waitlist email for entry ${w.id}`);
      await db.waitlistEntry.update({ where: { id: w.id }, data: { status: "WAITING", notifiedAt: null } }); // try again next time
    }
  }
  return sent;
}

/** Someone on the waitlist booked this event → take them off the list. */
export async function markWaitlistBooked(eventId: string, email: string, client: Prisma.TransactionClient = db) {
  await client.waitlistEntry.updateMany({ where: { eventId, email: email.toLowerCase(), status: { in: ["WAITING", "NOTIFIED"] } }, data: { status: "BOOKED" } });
}
