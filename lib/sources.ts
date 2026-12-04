/** Where a customer came from (shared by the browser tracker and the server). */
export const SOURCE_LABELS: Record<string, string> = {
  instagram: "Instagram", whatsapp: "WhatsApp", facebook: "Facebook", google: "Google", x: "X (Twitter)", linkedin: "LinkedIn",
  youtube: "YouTube", email: "Email", poster: "Poster / QR", sms: "SMS",
};
/** Quick tracked links the owner can copy for an event. */
export const SHARE_SOURCES = ["instagram", "whatsapp", "facebook", "email", "poster"] as const;

/** Keep only short, safe source names (letters, digits, _ . -). */
export function cleanSource(v: unknown): string | null {
  const s = String(v ?? "").trim().toLowerCase().slice(0, 40);
  return /^[a-z0-9][a-z0-9_.-]*$/.test(s) ? s : null;
}

/** Name a source from the referring site (external sites only). */
export function sourceFromReferrer(referrer: string, ownHost: string): string | null {
  let host = "";
  try { host = new URL(referrer).hostname.toLowerCase(); } catch { return null; }
  if (!host || host === ownHost) return null;
  const known: [RegExp, string][] = [
    [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"], [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
    [/(^|\.)google\./, "google"], [/(^|\.)(twitter\.com|x\.com|t\.co)$/, "x"], [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
    [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/(^|\.)(mail\.google\.com|outlook\.|mail\.)/, "email"],
  ];
  return known.find(([re]) => re.test(host))?.[1] ?? cleanSource(host.replace(/^www\./, ""));
}

export const sourceLabel = (s: string | null | undefined) => (s ? SOURCE_LABELS[s] ?? s : "Direct / unknown");
export const SOURCE_KEY = "tx_src";
