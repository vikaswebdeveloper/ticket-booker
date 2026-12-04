import { SignJWT, jwtVerify } from "jose";

const isProd = process.env.NODE_ENV === "production";
// "__Host-" cookies can only be set over HTTPS, for this exact host, on path "/" → harder to hijack
export const SESSION_COOKIE = isProd ? "__Host-et_session" : "et_session";

export type Role = "owner" | "scanner" | "client";
export type Session = { role: Role; sub: string; name: string; ver?: number };
export const SESSION_HOURS: Record<Role, number> = { owner: 24, scanner: 14, client: 24 };

function secret() {
  const s = process.env.AUTH_SECRET || "";
  if (s.length < 32 || /change-this/i.test(s)) {
    if (isProd) throw new Error("AUTH_SECRET must be a random string of at least 32 characters in production.");
    return new TextEncoder().encode(s || "dev-only-insecure-secret-do-not-use-in-production");
  }
  return new TextEncoder().encode(s);
}

export async function createSessionToken(s: Session) {
  return new SignJWT({ role: s.role, name: s.name, ver: s.ver ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(s.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS[s.role]}h`)
    .sign(secret());
}

export async function verifySessionToken(token?: string): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.role !== "owner" && payload.role !== "scanner" && payload.role !== "client") return null;
    return { role: payload.role, sub: String(payload.sub), name: String(payload.name ?? ""), ver: Number(payload.ver ?? 0) };
  } catch {
    return null;
  }
}
