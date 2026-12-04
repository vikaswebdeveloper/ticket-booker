"use server";
import { logActivity } from "@/lib/activity";
import { reportError } from "@/lib/errors";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { esc, sendMail, simpleEmail } from "@/lib/email";
import { formatDateTime } from "@/lib/utils";
import { audienceRecipients } from "@/lib/broadcast";

export type BroadcastState = { error?: string; ok?: { recipients: number } };

const clip = (v: FormDataEntryValue | null, n: number) => String(v ?? "").trim().slice(0, n);

/** Owner emails a message (time change, venue update...) to an event's ticket holders. Sent in the background. */
export async function broadcastToAttendees(eventId: string, _: BroadcastState, form: FormData): Promise<BroadcastState> {
  if (!(await getOwner())) return { error: "Please sign in again." };
  const event = await db.event.findUnique({ where: { id: eventId }, select: { id: true, title: true, startDate: true, venue: true, city: true, ticketTypes: { select: { id: true } } } });
  if (!event) return { error: "Event not found." };

  const audience = clip(form.get("audience"), 60);
  const validAudience = audience === "ALL" || audience === "NOT_ARRIVED" || (audience.startsWith("TYPE:") && event.ticketTypes.some((t) => `TYPE:${t.id}` === audience));
  if (!validAudience) return { error: "Choose who should get the message." };
  const subject = clip(form.get("subject"), 120);
  const message = clip(form.get("message"), 5000);
  if (subject.length < 3) return { error: "Please write a subject (at least 3 characters)." };
  if (message.length < 10) return { error: "Please write a message (at least 10 characters)." };

  // one message per event per minute (prevents double sends)
  const last = await db.broadcast.findFirst({ where: { eventId }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (last && Date.now() - +last.createdAt < 60_000) return { error: "A message was just sent for this event. Please wait a minute." };

  const people = await audienceRecipients(eventId, audience);
  if (people.length === 0) return { error: "Nobody matches that audience yet." };
  const record = await db.broadcast.create({ data: { eventId, subject, message, audience, recipients: people.length } });
  await logActivity({ action: "message.send", summary: `Emailed ${people.length} attendee${people.length === 1 ? "" : "s"} of "${event.title}": ${subject}`, eventId });

  const body = (name: string) =>
    `<p style="margin:0 0 14px">Hi ${esc(name.split(" ")[0])},</p>` +
    `<p style="margin:0 0 14px;white-space:pre-line">${esc(message)}</p>` +
    `<p style="margin:18px 0 0;color:#6b7385;font-size:13px">About: <b style="color:#0f0d1a">${esc(event.title)}</b> · ${esc(formatDateTime(event.startDate))} IST · ${esc(event.venue)}, ${esc(event.city)}</p>`;
  after(async () => {
    let sent = 0, failed = 0;
    for (const p of people) {
      try {
        await sendMail({ to: { name: p.name, address: p.email }, subject: `${subject} - ${event.title}`, html: simpleEmail(esc(subject), body(p.name)), text: `Hi ${p.name.split(" ")[0]},\n\n${message}\n\n${event.title} · ${formatDateTime(event.startDate)} IST · ${event.venue}, ${event.city}` });
        sent++;
      } catch (e) {
        failed++;
        void reportError("email", e, `Message to attendees of "${event.title}" could not be sent to ${p.email}`);
      }
    }
    await db.broadcast.update({ where: { id: record.id }, data: { sent, failed } });
  });

  revalidatePath(`/business/admin/events/${eventId}`);
  return { ok: { recipients: people.length } };
}
