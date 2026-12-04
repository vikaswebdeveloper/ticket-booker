"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";

/** Owner marks an error group as dealt with (it reopens by itself if it happens again). */
export async function resolveError(id: string): Promise<void> {
  if (!(await getOwner())) return;
  await db.errorLog.updateMany({ where: { id }, data: { resolved: true } });
  revalidatePath("/business/admin", "layout");
}
