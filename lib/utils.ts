import { randomBytes } from "crypto";
import { site } from "./site";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function formatINR(amount: number) {
  if (amount === 0) return "Free";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

/** Amount stored in paise → "₹1,162.55" (or "₹1,598" when it's a whole rupee). Never rounds away paise. */
export function formatPaise(paise: number) {
  const whole = paise % 100 === 0;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(paise / 100);
}

export function formatDate(d: Date | string, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: site.timeZone, ...opts }).format(new Date(d));
}

export function formatDateTime(d: Date | string) {
  return formatDate(d, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function formatTime(d: Date | string) {
  return formatDate(d, { hour: "numeric", minute: "2-digit" });
}

export function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

// Event times are entered and shown in IST (site.timeZone), regardless of server timezone.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
export function toISTInput(d?: Date | null) {
  if (!d) return "";
  return new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 16);
}
export function fromISTInput(s?: string | null) {
  if (!s) return null;
  const d = new Date(`${s}:00+05:30`);
  return isNaN(d.getTime()) ? null : d;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generateTicketCode() {
  const bytes = randomBytes(10);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return `TKT-${out.slice(0, 5)}-${out.slice(5)}`;
}
