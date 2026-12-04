import "server-only";
import { db } from "./db";
import { esc, sendMail, simpleEmail } from "./email";

const EMAIL_EVERY_MS = 15 * 60 * 1000;

/**
 * Records a server error (grouped by kind + message) and emails the owner (ADMIN_EMAIL) at most once per
 * group every 15 minutes. Also logs to the console. Never throws.
 */
export async function reportError(kind: string, err: unknown, detail?: string) {
  const message = String((err as Error)?.message ?? err ?? "Unknown error").replace(/\s+/g, " ").slice(0, 300);
  console.error(`[${kind}]`, message, detail ?? "", err);
  try {
    const key = `${kind}:${message}`.slice(0, 190);
    const row = await db.errorLog.upsert({
      where: { key },
      create: { key, kind, message, detail: detail?.slice(0, 2000) ?? null },
      update: { count: { increment: 1 }, lastAt: new Date(), resolved: false, ...(detail && { detail: detail.slice(0, 2000) }) },
    });
    const to = process.env.ADMIN_EMAIL;
    if (!to || (row.emailedAt && Date.now() - +row.emailedAt < EMAIL_EVERY_MS)) return;
    await db.errorLog.update({ where: { id: row.id }, data: { emailedAt: new Date() } });
    const site = process.env.SITE_URL || "";
    await sendMail({
      to: { name: "Owner", address: to },
      subject: `⚠ ${kind} error on your ticketing site`,
      html: simpleEmail("Something went wrong",
        `<p style="margin:0 0 12px"><b>${esc(kind)}</b>: ${esc(message)}</p>` +
        (detail ? `<p style="margin:0 0 12px;color:#6b7385;font-size:13px">${esc(detail.slice(0, 500))}</p>` : "") +
        `<p style="margin:0;color:#6b7385;font-size:13px">Seen ${row.count} time${row.count === 1 ? "" : "s"}. You'll get at most one email per error every 15 minutes.</p>`,
        site ? { label: "Open the error list", href: `${site}/business/admin/activity?tab=errors` } : undefined),
      text: `${kind}: ${message}\n${detail ?? ""}\nSeen ${row.count} time(s).`,
    });
  } catch (e) {
    console.error("[errors] could not record/email error", e); // never loop: no reportError here
  }
}
