import "server-only";
import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;
export const normalizeCode = (c: string) => c.trim().toUpperCase().replace(/\s+/g, "").slice(0, 32);

/** Check a coupon for a basket. Returns the discount in rupees, or a friendly error. */
export async function checkCoupon(tx: Tx, rawCode: string, eventId: string, tickets: number, subtotal: number) {
  const code = normalizeCode(rawCode);
  if (!code) return { error: "Enter a coupon code." } as const;
  const c = await tx.coupon.findUnique({ where: { code } });
  const now = new Date();
  if (!c || !c.active || (c.eventId && c.eventId !== eventId)) return { error: "This coupon code isn't valid for this event." } as const;
  if (c.startsAt && c.startsAt > now) return { error: "This coupon isn't active yet." } as const;
  if (c.endsAt && c.endsAt < now) return { error: "This coupon has expired." } as const;
  if (c.maxUses !== null && c.usedCount >= c.maxUses) return { error: "This coupon has been fully used." } as const;
  if (tickets < c.minTickets) return { error: `This coupon needs at least ${c.minTickets} tickets.` } as const;
  if (subtotal <= 0) return { error: "Coupons can't be used on free tickets." } as const;
  const discount = c.type === "FLAT" ? Math.min(c.value, subtotal) : Math.min(subtotal, Math.round((subtotal * c.value) / 100));
  return { coupon: c, discount, label: c.type === "FLAT" ? `₹${c.value} off` : `${c.value}% off` } as const;
}

/** Count one use, atomically respecting maxUses. */
export async function useCoupon(tx: Tx, id: string, maxUses: number | null) {
  const r = await tx.coupon.updateMany({ where: { id, ...(maxUses !== null && { usedCount: { lt: maxUses } }) }, data: { usedCount: { increment: 1 } } });
  return r.count === 1;
}

export async function releaseCoupon(tx: Tx, couponId: string | null) {
  if (couponId) await tx.coupon.updateMany({ where: { id: couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
}
