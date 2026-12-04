"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getClientSession } from "@/lib/session";
import { limitByIp } from "@/lib/rate-limit";
import { clip } from "@/lib/validate";

export type ChangeState = { error?: string; ok?: number };

/** Client asks the owner to change something in one of their events (lands in Admin → Enquiries). */
export async function requestChange(eventId: string, _: ChangeState, form: FormData): Promise<ChangeState> {
  const client = await getClientSession();
  if (!client) return { error: "Please sign in again." };
  const rl = await limitByIp("change-request", 10, 60 * 60 * 1000);
  if (!rl.ok) return { error: "Too many requests. Please try again later." };
  const event = await db.event.findFirst({ where: { id: clip(eventId, 40), clientId: client.id } }); // only their own event
  if (!event) return { error: "Event not found." };
  const message = clip(form.get("message"), 2000);
  if (message.length < 5) return { error: "Please describe what should change." };

  await db.contactMessage.create({
    data: {
      kind: "CHANGE_REQUEST",
      clientId: client.id,
      eventId: event.id,
      name: client.name,
      email: client.email || client.portalUsername || "client",
      phone: client.phone,
      company: client.company,
      message: `Change request for "${event.title}":\n\n${message}`,
    },
  });
  revalidatePath("/business/portal/event");
  return { ok: Date.now() };
}
