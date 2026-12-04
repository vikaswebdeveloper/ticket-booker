"use server";
import { logActivity } from "@/lib/activity";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { timingSafeEqual, createHash } from "crypto";
import { createSessionToken, SESSION_COOKIE, SESSION_HOURS, type Session } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyPassword, hashPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { clip } from "@/lib/validate";

export type LoginState = { error?: string };

const MAX_FAILS = 5; // per IP + login ID
const LOCK_MINUTES = 15;
const DUMMY_HASH = hashPassword("timing-equaliser-not-a-real-password");

function sameText(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

function ownerPasswordOk(password: string) {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (hash) return verifyPassword(password, hash);
  const plain = process.env.ADMIN_PASSWORD || "";
  if (process.env.NODE_ENV === "production" && plain.length < 12) {
    console.error("Refusing owner login: set ADMIN_PASSWORD_HASH (npm run hash-password) or a 12+ character ADMIN_PASSWORD.");
    return false;
  }
  return plain.length > 0 && sameText(password, plain);
}

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const id = clip(form.get("identifier"), 254).toLowerCase();
  const password = String(form.get("password") || "").slice(0, 200);
  const next = clip(form.get("next"), 200);
  const ip = await clientIp();
  const key = `${ip}|${id}`;

  // Throttle: per IP overall + DB-backed lockout per IP/login (survives restarts)
  if (!rateLimit(`login:${ip}`, 20, 15 * 60 * 1000).ok) return { error: "Too many attempts. Please wait 15 minutes." };
  const since = new Date(Date.now() - LOCK_MINUTES * 60000);
  const fails = await db.loginAttempt.count({ where: { key, createdAt: { gte: since } } });
  if (fails >= MAX_FAILS) return { error: `Too many failed attempts. Try again in ${LOCK_MINUTES} minutes.` };

  let session: Session | null = null;
  let disabled = false;
  const ownerEmail = (process.env.ADMIN_EMAIL || "").toLowerCase();
  if (ownerEmail && sameText(id, ownerEmail)) {
    if (ownerPasswordOk(password)) session = { role: "owner", sub: ownerEmail, name: "Owner" };
  } else if (await db.client.findUnique({ where: { portalUsername: id }, select: { id: true } })) {
    const c = await db.client.findUnique({ where: { portalUsername: id } });
    const ok = verifyPassword(password, c?.portalPasswordHash ?? DUMMY_HASH);
    if (c && ok) {
      if (!c.portalActive) disabled = true;
      else {
        session = { role: "client", sub: c.id, name: c.company || c.name, ver: c.portalTokenVersion };
        await db.client.update({ where: { id: c.id }, data: { portalLastLoginAt: new Date() } });
      }
    }
  } else {
    const u = await db.scannerUser.findUnique({ where: { username: id } });
    const ok = verifyPassword(password, u?.passwordHash ?? DUMMY_HASH); // same work whether or not the user exists
    if (u && ok) {
      if (!u.active) disabled = true;
      else {
        session = { role: "scanner", sub: u.id, name: u.name, ver: u.tokenVersion };
        await db.scannerUser.update({ where: { id: u.id }, data: { lastLoginAt: new Date() } });
      }
    }
  }

  if (!session) {
    await db.loginAttempt.create({ data: { key } });
    if (fails + 1 === MAX_FAILS) await logActivity({ action: "login.locked", actor: "System", summary: `Login "${id.slice(0, 60)}" locked for ${LOCK_MINUTES} minutes after ${MAX_FAILS} wrong passwords` });
    await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 3600 * 1000) } } });
    return { error: disabled ? "This account is disabled. Contact the event owner." : "Invalid login ID or password." };
  }
  await db.loginAttempt.deleteMany({ where: { key } });
  await logActivity({ action: `login.${session.role === "scanner" ? "staff" : session.role}`, actor: session.role === "owner" ? "Owner" : session.name, summary: `${session.role === "owner" ? "Owner" : session.role === "scanner" ? `Scanner staff ${session.name}` : `Client ${session.name}`} signed in` });

  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(session), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS[session.role] * 3600,
  });
  if (session.role === "scanner") redirect("/business/scan");
  if (session.role === "client") redirect("/business/portal");
  redirect(/^\/business\/admin(\/[\w\-/]*)?$/.test(next) ? next : "/business/admin"); // only internal admin paths (no open redirect)
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/business/login");
}
