/** Shared input hygiene helpers */
export const clip = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
export const isEmail = (s: string) => s.length <= 254 && /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i.test(s);
export const isPhone = (s: string) => /^[+\d][\d\s-]{6,19}$/.test(s);
/** Only allow http(s) image/links - blocks javascript:, data: etc. */
export function safeUrl(s: string) {
  if (!s) return "";
  if (/^\/uploads\/[a-f0-9]{32}\.webp$/.test(s)) return s; // our own uploaded images
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString().slice(0, 1000) : "";
  } catch {
    return "";
  }
}
