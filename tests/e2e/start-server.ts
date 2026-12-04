/**
 * Prepares a fresh TEST database (prisma/e2e.db: demo events + a scanner account + a client portal login)
 * and starts the dev server on the e2e port. Run by Playwright (playwright.config.ts → webServer).
 */
import { execSync, spawn } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../../lib/password";
import { CLIENT, PORT, ROOT, STAFF, TMP, serverEnv } from "./env";

async function main() {
  const env = { ...process.env, ...serverEnv } as NodeJS.ProcessEnv;
  rmSync(TMP, { recursive: true, force: true });
  // the test database is rebuilt every run (new IDs), so the test server's cached pages must go too
  for (const dir of [".next-e2e/cache", ".next-e2e/dev/cache"]) rmSync(path.join(ROOT, dir), { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  execSync("npx prisma db push --force-reset --skip-generate", { cwd: ROOT, env, stdio: "inherit" });
  execSync("npx tsx prisma/seed.ts", { cwd: ROOT, env, stdio: "inherit" });

  const db = new PrismaClient({ datasources: { db: { url: serverEnv.DATABASE_URL } } });
  const neon = await db.event.findUniqueOrThrow({ where: { slug: "neon-nights-2026" } });
  await db.scannerUser.create({ data: { name: "E2E Gate", username: STAFF.username, passwordHash: hashPassword(STAFF.password), allEvents: false, events: { connect: [{ id: neon.id }] } } });
  await db.client.update({ where: { id: neon.clientId }, data: { portalUsername: CLIENT.username, portalPasswordHash: hashPassword(CLIENT.password), portalActive: true } });
  await db.$disconnect();

  // shell on Windows: npx is a .cmd file there, which Node only starts through a shell
  const server = spawn("npx", ["next", "dev", "--port", String(PORT)], { cwd: ROOT, env, stdio: "inherit", shell: process.platform === "win32" });
  const stop = () => server.kill("SIGTERM");
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  server.on("exit", (code) => process.exit(code ?? 0));
}
main().catch((e) => { console.error(e); process.exit(1); });
