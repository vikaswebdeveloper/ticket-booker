import "server-only";
import { db } from "./db";
import { clientIp } from "./rate-limit";

export type ActivityInput = {
  action: string; // e.g. "refund.booking"
  summary: string; // one readable line
  actor?: string; // defaults to "Owner"
  eventId?: string | null;
  targetId?: string | null;
  amountPaise?: number | null;
};

/** Records a money/access action for Admin → Activity. Never throws (logging must not break the action). */
export async function logActivity(a: ActivityInput) {
  try {
    let ip: string | null = null;
    try { ip = await clientIp(); } catch { /* no request (background job) */ }
    await db.activityLog.create({
      data: { action: a.action, summary: a.summary.slice(0, 500), actor: (a.actor ?? "Owner").slice(0, 80), eventId: a.eventId ?? null, targetId: a.targetId ?? null, amountPaise: a.amountPaise ?? null, ip },
    });
    if (Math.random() < 0.01) await db.activityLog.deleteMany({ where: { at: { lt: new Date(Date.now() - 365 * 86400_000) } } }); // keep 1 year
  } catch (e) {
    console.error("[activity] could not record", a.action, e);
  }
}

/** Groups for the Activity page filter. */
export const ACTIVITY_GROUPS: Record<string, { label: string; prefixes: string[] }> = {
  money: { label: "Money", prefixes: ["refund.", "cancel.", "payout.", "fee.", "comp."] },
  events: { label: "Events", prefixes: ["event."] },
  coupons: { label: "Coupons", prefixes: ["coupon."] },
  access: { label: "Access", prefixes: ["staff.", "portal.", "client."] },
  messages: { label: "Messages", prefixes: ["message."] },
  logins: { label: "Logins", prefixes: ["login."] },
};
