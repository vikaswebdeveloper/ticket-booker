import { reportError } from "./errors";
import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import QRCode from "qrcode";
import nodemailer from "nodemailer";
import { db } from "./db";
import { site } from "./site";
import { formatDateTime, formatINR } from "./utils";
import { itemsSummary } from "./items";

/**
 * Ticket confirmation emails.
 * Configure SMTP in .env (works with Brevo, Zoho, Gmail, Hostinger, Amazon SES …).
 * Without SMTP in development, emails are saved as HTML previews in ./.emails/ instead of being sent.
 */
const SMTP = {
  host: process.env.SMTP_HOST || "",
  port: Number(process.env.SMTP_PORT || 587),
  user: process.env.SMTP_USER || "",
  pass: process.env.SMTP_PASS || "",
  from: process.env.MAIL_FROM || `${site.name} <${site.legal.supportEmail}>`,
};
const smtpReady = () => Boolean(SMTP.host && SMTP.user && SMTP.pass);

/**
 * Send one email (or, without SMTP in development, save it as an HTML preview in ./.emails/).
 * Throws on failure so callers can record the error.
 */
export async function sendMail(m: {
  to: { name: string; address: string };
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; cid?: string }[];
  previewHtml?: string; // version with images inlined, for the local preview file
}) {
  if (!smtpReady()) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP is not configured");
    const dir = process.env.EMAIL_PREVIEW_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".emails"); // tests use their own folder
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, `${Date.now()}-${m.to.address.replace(/[^a-z0-9@._-]/gi, "_")}.html`);
    await writeFile(file, m.previewHtml ?? m.html);
    console.log(`[email] SMTP not configured - preview saved: ${file}`);
    return;
  }
  const transport = nodemailer.createTransport({
    host: SMTP.host, port: SMTP.port, secure: SMTP.port === 465,
    auth: { user: SMTP.user, pass: SMTP.pass },
    connectionTimeout: 15000, greetingTimeout: 10000, socketTimeout: 20000,
    disableFileAccess: true, disableUrlAccess: true,
  });
  await transport.sendMail({ from: SMTP.from, to: m.to, subject: m.subject, html: m.html, text: m.text, attachments: m.attachments });
}

/** Shared branded layout for simple emails (waitlist etc.). `body` must already be escaped HTML. */
export function simpleEmail(title: string, body: string, cta?: { label: string; href: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f6f5fb;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5fb;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden">
      <tr><td style="background-color:#9333ea;background:linear-gradient(135deg,#7c3aed,#c026d3,#ec4899);padding:24px 28px">
        <p style="margin:0;color:#ffffff;opacity:.85;font-size:13px;font-weight:600">${esc(site.name)}</p>
        <h1 style="margin:6px 0 0;color:#ffffff;font-size:22px;line-height:1.3">${title}</h1>
      </td></tr>
      <tr><td style="padding:24px 28px;color:#0f0d1a;font-size:15px;line-height:1.6">${body}
        ${cta ? `<p style="margin:24px 0 4px"><a href="${esc(cta.href)}" style="display:inline-block;background:#9333ea;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:12px">${esc(cta.label)}</a></p>` : ""}
      </td></tr>
      <tr><td style="padding:16px 28px;border-top:1px solid #ecebf5;color:#6b7385;font-size:12px">${esc(site.legal.entityName)} · ${esc(site.legal.supportEmail)}</td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function renderTicketsEmail(b: {
  id: string;
  name: string; quantity: number; total: number; discount: number; couponCode: string | null; comp: boolean;
  event: { title: string; startDate: Date; endDate: Date | null; venue: string; address: string | null; city: string; gatesOpen: string | null };
  items: { quantity: number; ticketType: { name: string } }[];
  ticketType?: { name: string } | null;
  tickets: { code: string; ticketType: { name: string } }[];
}, qrSrc: (i: number) => string, reminder = false) {
  const e = b.event;
  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 0;color:#6b7385;font-size:13px;width:120px;vertical-align:top">${k}</td><td style="padding:6px 0;color:#0f0d1a;font-size:14px;font-weight:600">${v}</td></tr>`;
  const tickets = b.tickets.map((t, i) => `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px dashed #d4d2de;border-radius:14px;margin:0 0 14px">
      <tr>
        <td style="padding:18px 20px;vertical-align:middle">
          <p style="margin:0;color:#a21caf;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase">Ticket ${i + 1} of ${b.tickets.length}</p>
          <p style="margin:6px 0 0;color:#0f0d1a;font-size:16px;font-weight:700">${esc(t.ticketType.name)} · 1 Admit</p>
          <p style="margin:8px 0 0;font-family:Menlo,Consolas,monospace;color:#334155;font-size:14px;letter-spacing:.06em">${esc(t.code)}</p>
        </td>
        <td style="padding:14px;width:150px;text-align:right"><img src="${qrSrc(i)}" width="140" height="140" alt="QR code ${esc(t.code)}" style="display:block;border-radius:8px" /></td>
      </tr>
    </table>`).join("");

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your tickets</title></head>
<body style="margin:0;background:#f6f5fb;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5fb;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 8px 30px rgba(76,29,149,.08)">
      <tr><td style="background:linear-gradient(135deg,#7c3aed,#c026d3,#ec4899);background-color:#9333ea;padding:28px 28px 24px">
        <p style="margin:0;color:#ffffff;opacity:.85;font-size:13px;font-weight:600">${esc(site.name)} · ${reminder ? "Event reminder" : "Booking confirmed"}</p>
        <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;line-height:1.25">${esc(e.title)}</h1>
      </td></tr>
      <tr><td style="padding:24px 28px 8px">
        <p style="margin:0 0 16px;color:#0f0d1a;font-size:15px">Hi ${esc(b.name.split(" ")[0])}, ${reminder ? `see you soon! The event starts ${esc(formatDateTime(e.startDate))} IST. Your` : "you're going! 🎉 Your"} ${b.quantity > 1 ? `${b.quantity} tickets are` : "ticket is"} below.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          ${row("Booking ID", `<span style="font-family:Menlo,Consolas,monospace;font-size:13px;letter-spacing:.02em;word-break:break-all">${esc(b.id)}</span>`)}
          ${row("When", `${esc(formatDateTime(e.startDate))} IST`)}
          ${e.gatesOpen ? row("Gates open", esc(e.gatesOpen)) : ""}
          ${row("Where", `${esc(e.venue)}${e.address ? `, ${esc(e.address)}` : ""}, ${esc(e.city)}`)}
          ${row("Name", esc(b.name))}
          ${row("Tickets", esc(itemsSummary(b)))}
          ${b.couponCode ? row("Coupon", `${esc(b.couponCode)} (−${esc(formatINR(b.discount))})`) : ""}
          ${b.comp ? row("Ticket", "Complimentary pass") : row("Total paid", esc(formatINR(b.total)))}
        </table>
      </td></tr>
      <tr><td style="padding:16px 28px 4px">${tickets}</td></tr>
      <tr><td style="padding:4px 28px 24px">
        <div style="background:#f6f5fb;border-radius:12px;padding:14px 16px;color:#4b5567;font-size:13px;line-height:1.6">
          <b style="color:#0f0d1a">At the entrance:</b> show the QR code on your phone (or printed). Each QR code works <b>once</b> - please don't share it.
          Keep this email: to view your tickets again or request a cancellation, use <b>Manage my booking</b> on our website with your <b>Booking ID</b>, email and phone number.
        </div>
      </td></tr>
      <tr><td style="padding:18px 28px;border-top:1px solid #ecebf5;color:#6b7385;font-size:12px;line-height:1.6">
        Questions? Write to <a href="mailto:${esc(site.legal.supportEmail)}" style="color:#a21caf">${esc(site.legal.supportEmail)}</a> or call ${esc(site.phone)}.<br>
        ${esc(site.legal.entityName)} · ${esc(site.legal.registeredAddress)}
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

/**
 * Email the QR tickets of a confirmed booking. Sent at most once (claimed in the DB),
 * never throws - a failed email must not break a booking. The email deliberately
 * contains no link to the booking page.
 */
export async function sendTicketsEmail(bookingId: string) {
  const claim = await db.booking.updateMany({ where: { id: bookingId, status: "CONFIRMED", ticketsEmailedAt: null }, data: { ticketsEmailedAt: new Date(), emailError: null } });
  if (claim.count === 0) return;
  const b = await db.booking.findUnique({
    where: { id: bookingId },
    include: { event: true, ticketType: true, items: { include: { ticketType: true } }, tickets: { where: { cancelledAt: null }, orderBy: { createdAt: "asc" }, include: { ticketType: true } } },
  });
  if (!b || b.tickets.length === 0) return;

  try {
    const pngs = await Promise.all(b.tickets.map((t) => QRCode.toBuffer(t.code, { width: 420, margin: 1, errorCorrectionLevel: "M" })));
    const subject = `Your tickets: ${b.event.title} - ${formatDateTime(b.event.startDate)}`;

    await sendMail({
      to: { name: b.name, address: b.email },
      subject,
      html: renderTicketsEmail(b, (i) => `cid:ticket-${i}@tickets`), // inline images (shown by Gmail, Outlook, Apple Mail)
      previewHtml: renderTicketsEmail(b, (i) => `data:image/png;base64,${pngs[i].toString("base64")}`),
      text: `${b.event.title}\n${formatDateTime(b.event.startDate)} IST · ${b.event.venue}, ${b.event.city}\nBooking ID: ${b.id}\n\nTicket codes:\n${b.tickets.map((t) => `- ${t.code}`).join("\n")}\n\nShow the QR codes (attached) at the entrance.`,
      attachments: pngs.map((content, i) => ({ filename: `${b.tickets[i].code}.png`, content, cid: `ticket-${i}@tickets` })),
    });
  } catch (err) {
    void reportError("email", err, `Tickets email for booking ${bookingId}`);
    await db.booking.update({ where: { id: bookingId }, data: { ticketsEmailedAt: null, emailError: String((err as Error)?.message ?? err).slice(0, 300) } });
  }
}

/**
 * "See you soon" reminder with the QR tickets again, ~24h before the event (called by /api/cron/reminders).
 * Claimed in the DB so it is sent at most once; on failure the claim is released for the next run.
 */
export async function sendReminderEmail(bookingId: string): Promise<boolean> {
  const claim = await db.booking.updateMany({ where: { id: bookingId, status: "CONFIRMED", reminderSentAt: null }, data: { reminderSentAt: new Date() } });
  if (claim.count === 0) return false;
  const b = await db.booking.findUnique({
    where: { id: bookingId },
    include: { event: true, ticketType: true, items: { include: { ticketType: true } }, tickets: { where: { cancelledAt: null }, orderBy: { createdAt: "asc" }, include: { ticketType: true } } },
  });
  if (!b || b.tickets.length === 0) return false;
  try {
    const pngs = await Promise.all(b.tickets.map((t) => QRCode.toBuffer(t.code, { width: 420, margin: 1, errorCorrectionLevel: "M" })));
    await sendMail({
      to: { name: b.name, address: b.email },
      subject: `Reminder: ${b.event.title} - ${formatDateTime(b.event.startDate)}`,
      html: renderTicketsEmail(b, (i) => `cid:ticket-${i}@tickets`, true),
      previewHtml: renderTicketsEmail(b, (i) => `data:image/png;base64,${pngs[i].toString("base64")}`, true),
      text: `See you soon at ${b.event.title}!\n${formatDateTime(b.event.startDate)} IST · ${b.event.venue}, ${b.event.city}\nBooking ID: ${b.id}\n\nTicket codes:\n${b.tickets.map((t) => `- ${t.code}`).join("\n")}\n\nShow the QR codes (attached) at the entrance.`,
      attachments: pngs.map((content, i) => ({ filename: `${b.tickets[i].code}.png`, content, cid: `ticket-${i}@tickets` })),
    });
    return true;
  } catch (err) {
    void reportError("email", err, `Reminder email for booking ${bookingId}`);
    await db.booking.update({ where: { id: bookingId }, data: { reminderSentAt: null } });
    return false;
  }
}

export { esc };
