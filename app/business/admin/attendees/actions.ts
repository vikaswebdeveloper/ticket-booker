"use server";
import { logActivity } from "@/lib/activity";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { clip, isEmail, isPhone } from "@/lib/validate";
import { createConfirmedBooking } from "@/lib/bookings";
import { sendTicketsEmail } from "@/lib/email";

export type CompState = { error?: string; ok?: { bookingId: string; count: number; email: string } };

/**
 * Owner issues complimentary passes (guests, sponsors, media). They are EXTRA seats:
 * they do not reduce the tickets on sale and are not counted as sold.
 */
export async function issueCompPasses(eventId: string, _: CompState, form: FormData): Promise<CompState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const ticketTypeId = clip(form.get("ticketTypeId"), 40);
  const quantity = Number(form.get("quantity") || 1);
  const name = clip(form.get("name"), 80);
  const email = clip(form.get("email"), 254).toLowerCase();
  const phone = clip(form.get("phone"), 20);
  const note = clip(form.get("note"), 120);
  if (name.length < 2) return { error: "Enter the guest's name." };
  if (!isEmail(email)) return { error: "Enter a valid email (the passes are emailed there)." };
  if (phone && !isPhone(phone)) return { error: "Enter a valid phone number or leave it empty." };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) return { error: "Choose 1 to 20 passes." };

  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || event.status === "CANCELLED") return { error: "This event can't receive passes." };
  if ((event.endDate ?? event.startDate) < new Date()) return { error: "This event has already ended." };
  const tt = await db.ticketType.findFirst({ where: { id: ticketTypeId, eventId } });
  if (!tt) return { error: "Choose a ticket type." };

  const b = await db.$transaction((tx) =>
    createConfirmedBooking(
      tx,
      { eventId, name, email, phone: phone || null, quantity, subtotal: 0, discount: 0, total: 0, comp: true, compNote: note || null },
      [{ ticketTypeId: tt.id, quantity, unitPrice: 0 }],
    ),
  );
  after(() => sendTicketsEmail(b.id));
  await logActivity({ action: "comp.issue", summary: `Issued ${quantity} complimentary pass${quantity === 1 ? "" : "es"} (${tt.name}) to ${name}${note ? ` - ${note}` : ""}`, eventId, targetId: b.id });
  revalidatePath("/business/admin", "layout");
  return { ok: { bookingId: b.id, count: quantity, email } };
}
