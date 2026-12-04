"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { notifyWaitlist } from "@/lib/waitlist";

/** Owner sends the "tickets available" email to one person right now. */
export async function notifyEntry(id: string): Promise<void> {
  if (!(await getOwner())) return;
  const w = await db.waitlistEntry.findUnique({ where: { id } });
  if (!w) return;
  if (w.status === "NOTIFIED") await db.waitlistEntry.update({ where: { id }, data: { status: "WAITING" } }); // allow a re-send
  await notifyWaitlist(w.ticketTypeId, id);
  revalidatePath("/business/admin/waitlist");
}

export async function removeEntry(id: string): Promise<void> {
  if (!(await getOwner())) return;
  await db.waitlistEntry.updateMany({ where: { id }, data: { status: "REMOVED" } });
  revalidatePath("/business/admin/waitlist");
}
