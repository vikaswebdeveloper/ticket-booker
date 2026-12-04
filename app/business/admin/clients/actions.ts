"use server";
import { logActivity } from "@/lib/activity";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { clip, isEmail, isPhone } from "@/lib/validate";
import { LINKED_ACCOUNT_RE } from "@/lib/razorpay";
import { hashPassword } from "@/lib/password";

export type ClientState = { error?: string; ok?: number };

function payoutFields(form: FormData) {
  const acc = clip(form.get("razorpayAccountId"), 40);
  const pct = Number(clip(form.get("commissionPercent"), 6) || 2);
  if (acc && !LINKED_ACCOUNT_RE.test(acc)) return { error: "Linked account ID looks wrong - it should look like acc_XXXXXXXXXXXXXX." };
  if (!Number.isFinite(pct) || pct < 0 || pct > 50) return { error: "Commission must be between 0% and 50%." };
  return { data: { razorpayAccountId: acc || null, commissionPercent: Math.round(pct * 100) / 100 } };
}

export async function createClient(_: ClientState, form: FormData): Promise<ClientState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const name = clip(form.get("name"), 100);
  const email = clip(form.get("email"), 254);
  const phone = clip(form.get("phone"), 20);
  if (!name) return { error: "Name is required." };
  if (email && !isEmail(email)) return { error: "Invalid email." };
  if (phone && !isPhone(phone)) return { error: "Invalid phone number." };
  const p = payoutFields(form);
  if (p.error) return { error: p.error };
  await db.client.create({ data: { name, company: clip(form.get("company"), 120) || null, email: email || null, phone: phone || null, ...p.data } });
  await logActivity({ action: "client.create", summary: `Added client ${name}` });
  revalidatePath("/business/admin/clients");
  return { ok: Date.now() };
}

export async function updateClientPayout(id: string, _: ClientState, form: FormData): Promise<ClientState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const p = payoutFields(form);
  if (p.error) return { error: p.error };
  const updated = await db.client.update({ where: { id }, data: p.data! });
  await logActivity({ action: "client.payout", summary: `Changed payout settings of ${updated.company || updated.name} (commission ${updated.commissionPercent}%, linked account ${updated.razorpayAccountId ? "set" : "none"})`, targetId: id });
  revalidatePath("/business/admin", "layout");
  return { ok: Date.now() };
}

export async function deleteClient(id: string) {
  if (!(await getOwner())) return;
  const count = await db.event.count({ where: { clientId: id } });
  if (count > 0) return;
  const gone = await db.client.delete({ where: { id } });
  await logActivity({ action: "client.delete", summary: `Deleted client ${gone.company || gone.name}` });
  revalidatePath("/business/admin/clients");
}

const LOGIN_ID = /^[a-z0-9._@-]{3,60}$/;

/** Owner sets up / updates a client's read-only portal login. */
export async function savePortalAccess(id: string, _: ClientState, form: FormData): Promise<ClientState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const c = await db.client.findUnique({ where: { id } });
  if (!c) return { error: "Client not found." };
  const username = clip(form.get("portalUsername"), 60).toLowerCase();
  const password = String(form.get("portalPassword") || "").slice(0, 200);
  const active = form.get("portalActive") === "on";

  if (!LOGIN_ID.test(username)) return { error: "Login ID must be 3-60 characters: letters, numbers, dot, dash, underscore or @." };
  if (username === (process.env.ADMIN_EMAIL || "").toLowerCase()) return { error: "That login ID is reserved." };
  const taken = await db.client.findFirst({ where: { portalUsername: username, id: { not: id } } });
  if (taken || (await db.scannerUser.findUnique({ where: { username } }))) return { error: `Login ID "${username}" is already in use.` };
  if (!c.portalPasswordHash && password.length < 8) return { error: "Set a password (at least 8 characters)." };
  if (password && password.length < 8) return { error: "Password must be at least 8 characters." };

  const signOut = !!password || (c.portalActive && !active) || (c.portalUsername !== null && c.portalUsername !== username);
  await db.client.update({
    where: { id },
    data: {
      portalUsername: username,
      portalActive: active,
      ...(password && { portalPasswordHash: hashPassword(password) }),
      ...(signOut && { portalTokenVersion: { increment: 1 } }),
    },
  });
  await logActivity({ action: "portal.access", summary: `Portal access for ${c.company || c.name}: ${active ? "on" : "off"}, login "${username}"${password ? ", new password" : ""}`, targetId: id });
  revalidatePath("/business/admin/clients");
  return { ok: Date.now() };
}

/** Owner received the owed Razorpay fees another way (e.g. bank transfer) → clear the balance. */
export async function settleFeeDue(id: string): Promise<void> {
  if (!(await getOwner())) return;
  const before = await db.client.findUnique({ where: { id }, select: { name: true, company: true, feeDuePaise: true } });
  await db.client.update({ where: { id }, data: { feeDuePaise: 0 } });
  if (before) await logActivity({ action: "fee.settle", summary: `Marked fees owed by ${before.company || before.name} as settled`, targetId: id, amountPaise: before.feeDuePaise });
  revalidatePath("/business/admin/clients");
}
