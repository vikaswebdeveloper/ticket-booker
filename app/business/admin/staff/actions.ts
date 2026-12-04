"use server";
import { logActivity } from "@/lib/activity";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { hashPassword } from "@/lib/password";

export type StaffState = { error?: string; ok?: number };

const USERNAME = /^[a-z0-9._-]{3,30}$/;

function readEvents(form: FormData) {
  const all = form.get("allEvents") === "on";
  const ids = form.getAll("eventIds").map(String).filter(Boolean);
  return { all, ids };
}

export async function createStaff(_: StaffState, form: FormData): Promise<StaffState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const name = String(form.get("name") || "").trim().slice(0, 80);
  const username = String(form.get("username") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const { all, ids } = readEvents(form);

  if (!name) return { error: "Name is required." };
  if (!USERNAME.test(username)) return { error: "User ID must be 3-30 characters: letters, numbers, dot, dash or underscore." };
  if (username === (process.env.ADMIN_EMAIL || "").toLowerCase()) return { error: "That user ID is reserved." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (!all && ids.length === 0) return { error: "Assign at least one event, or choose “All events”." };
  if ((await db.scannerUser.findUnique({ where: { username } })) || (await db.client.findUnique({ where: { portalUsername: username } })))
    return { error: `User ID "${username}" is already taken.` };

  await db.scannerUser.create({
    data: { name, username, passwordHash: hashPassword(password), allEvents: all, events: all ? undefined : { connect: ids.map((id) => ({ id })) } },
  });
  await logActivity({ action: "staff.create", summary: `Added scanner staff ${name} ("${username}", ${all ? "all events" : `${ids.length} event${ids.length === 1 ? "" : "s"}`})` });
  revalidatePath("/business/admin/staff");
  return { ok: Date.now() };
}

export async function updateStaffEvents(id: string, _: StaffState, form: FormData): Promise<StaffState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const { all, ids } = readEvents(form);
  if (!all && ids.length === 0) return { error: "Assign at least one event, or choose “All events”." };
  const u = await db.scannerUser.update({ where: { id }, data: { allEvents: all, events: { set: all ? [] : ids.map((eid) => ({ id: eid })) } } });
  await logActivity({ action: "staff.events", summary: `Changed events of scanner staff ${u.name} (${all ? "all events" : `${ids.length} event${ids.length === 1 ? "" : "s"}`})`, targetId: id });
  revalidatePath("/business/admin/staff");
  return { ok: Date.now() };
}

export async function resetStaffPassword(id: string, _: StaffState, form: FormData): Promise<StaffState> {
  if (!(await getOwner())) return { error: "Unauthorized" };
  const password = String(form.get("password") || "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  // bumping tokenVersion signs the staff member out everywhere
  const u = await db.scannerUser.update({ where: { id }, data: { passwordHash: hashPassword(password), tokenVersion: { increment: 1 } } });
  await logActivity({ action: "staff.password", summary: `Reset the password of scanner staff ${u.name} (signed out everywhere)`, targetId: id });
  return { ok: Date.now() };
}

export async function toggleStaff(id: string) {
  if (!(await getOwner())) return;
  const u = await db.scannerUser.findUnique({ where: { id } });
  if (!u) return;
  await db.scannerUser.update({ where: { id }, data: { active: !u.active, tokenVersion: { increment: 1 } } });
  await logActivity({ action: u.active ? "staff.disable" : "staff.enable", summary: `${u.active ? "Disabled" : "Enabled"} scanner staff ${u.name}`, targetId: id });
  revalidatePath("/business/admin/staff");
}

export async function deleteStaff(id: string) {
  if (!(await getOwner())) return;
  const gone = await db.scannerUser.delete({ where: { id } });
  await logActivity({ action: "staff.delete", summary: `Deleted scanner staff ${gone.name} ("${gone.username}")` });
  revalidatePath("/business/admin/staff");
}
