"use server";
import { logActivity } from "@/lib/activity";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { clip } from "@/lib/validate";
import { fromISTInput } from "@/lib/utils";
import { normalizeCode } from "@/lib/coupons";

export type CouponFormState = { error?: string; ok?: number };

export async function createCoupon(_: CouponFormState, form: FormData): Promise<CouponFormState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const code = normalizeCode(clip(form.get("code"), 40));
  const type = form.get("type") === "FLAT" ? "FLAT" : "PERCENT";
  const value = Number(form.get("value"));
  const maxUses = clip(form.get("maxUses"), 8) ? Number(form.get("maxUses")) : null;
  const minTickets = Number(form.get("minTickets") || 1);
  const eventId = clip(form.get("eventId"), 40) || null;
  const startsAt = fromISTInput(clip(form.get("startsAt"), 16));
  const endsAt = fromISTInput(clip(form.get("endsAt"), 16));

  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return { error: "Code must be 3-32 letters/numbers (dash and underscore allowed)." };
  if (!Number.isInteger(value) || value < 1 || (type === "PERCENT" && value > 100) || value > 10_00_000) return { error: type === "PERCENT" ? "Percent must be 1-100." : "Enter a valid rupee amount." };
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) return { error: "Usage limit must be a whole number (or empty for unlimited)." };
  if (!Number.isInteger(minTickets) || minTickets < 1 || minTickets > 10) return { error: "Minimum tickets must be 1-10." };
  if (startsAt && endsAt && endsAt <= startsAt) return { error: "End must be after start." };
  if (eventId && !(await db.event.findUnique({ where: { id: eventId } }))) return { error: "Event not found." };
  if (await db.coupon.findUnique({ where: { code } })) return { error: `Code ${code} already exists.` };

  await db.coupon.create({ data: { code, type, value, maxUses, minTickets, eventId, startsAt, endsAt } });
  await logActivity({ action: "coupon.create", summary: `Created coupon ${code} (${type === "FLAT" ? `₹${value} off` : `${value}% off`}${maxUses ? `, ${maxUses} uses` : ""})`, eventId });
  revalidatePath("/business/admin/coupons");
  return { ok: Date.now() };
}

export async function toggleCoupon(id: string) {
  if (!(await getOwner())) return;
  const c = await db.coupon.findUnique({ where: { id } });
  if (c) {
    await db.coupon.update({ where: { id }, data: { active: !c.active } });
    await logActivity({ action: c.active ? "coupon.off" : "coupon.on", summary: `Turned coupon ${c.code} ${c.active ? "off" : "on"}`, eventId: c.eventId });
  }
  revalidatePath("/business/admin/coupons");
}

export async function deleteCoupon(id: string) {
  if (!(await getOwner())) return;
  // used coupons are kept for the records - they can only be switched off
  const c = await db.coupon.findUnique({ where: { id }, select: { code: true } });
  const r = await db.coupon.deleteMany({ where: { id, usedCount: 0, bookings: { none: {} } } });
  if (r.count && c) await logActivity({ action: "coupon.delete", summary: `Deleted unused coupon ${c.code}` });
  revalidatePath("/business/admin/coupons");
}
