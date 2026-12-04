"use server";
import { db } from "@/lib/db";
import { limitByIp } from "@/lib/rate-limit";
import { clip, isEmail, isPhone } from "@/lib/validate";

export type WaitlistState = { error?: string; ok?: { position: number; type: string; already?: boolean } };

export async function joinWaitlist(_: WaitlistState, form: FormData): Promise<WaitlistState> {
  if (clip(form.get("website"), 100)) return { ok: { position: 0, type: "" } }; // bot
  const rl = await limitByIp("waitlist", 6, 60 * 60 * 1000);
  if (!rl.ok) return { error: "Too many attempts. Please try again later." };

  const eventId = clip(form.get("eventId"), 40);
  const ticketTypeId = clip(form.get("ticketTypeId"), 40);
  const name = clip(form.get("name"), 80);
  const email = clip(form.get("email"), 254).toLowerCase();
  const phone = clip(form.get("phone"), 20);
  const quantity = Number(form.get("quantity") || 1);
  if (name.length < 2) return { error: "Please enter your name." };
  if (!isEmail(email)) return { error: "Please enter a valid email address." };
  if (!isPhone(phone)) return { error: "Please enter a valid phone number." };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return { error: "Choose 1 to 10 tickets." };

  const tt = await db.ticketType.findFirst({ where: { id: ticketTypeId, eventId }, include: { event: true } });
  if (!tt || tt.event.status !== "PUBLISHED" || (tt.event.endDate ?? tt.event.startDate) < new Date()) return { error: "This event isn't taking waitlist sign-ups." };
  if (tt.salesEnd && tt.salesEnd < new Date()) return { error: `${tt.name} sales have ended.` };
  if (tt.quantity - tt.sold > 0) return { error: `${tt.name} tickets are available right now - you can book them above.` };

  const existing = await db.waitlistEntry.findUnique({ where: { ticketTypeId_email: { ticketTypeId, email } } });
  if (existing && (existing.status === "WAITING" || existing.status === "NOTIFIED")) {
    const position = await db.waitlistEntry.count({ where: { ticketTypeId, status: "WAITING", createdAt: { lte: existing.createdAt } } });
    return { ok: { position: Math.max(position, 1), type: tt.name, already: true } };
  }
  const entry = existing
    ? await db.waitlistEntry.update({ where: { id: existing.id }, data: { name, phone, quantity, status: "WAITING", notifiedAt: null, createdAt: new Date() } })
    : await db.waitlistEntry.create({ data: { eventId, ticketTypeId, name, email, phone, quantity } });
  const position = await db.waitlistEntry.count({ where: { ticketTypeId, status: "WAITING", createdAt: { lte: entry.createdAt } } });
  return { ok: { position, type: tt.name } };
}
