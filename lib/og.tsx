import "server-only";
import { readFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { lookup } from "dns/promises";
import { isIP } from "net";
import { UPLOAD_DIR, UPLOAD_NAME_RE } from "./uploads";

export const OG_SIZE = { width: 1200, height: 630 };

/** True for loopback, private, link-local, CGNAT, multicast and other non-public addresses. */
function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")) return true;
    const mapped = v.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? isPrivateIp(mapped[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
}

/** Only fetch https URLs whose host resolves to public internet addresses. */
async function isSafePublicUrl(raw: string) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password) return false;
    const addrs = isIP(u.hostname) ? [{ address: u.hostname }] : await lookup(u.hostname, { all: true });
    return addrs.length > 0 && addrs.every((a) => !isPrivateIp(a.address));
  } catch {
    return false;
  }
}

/** Load a banner (our upload or an https link) and return it as a 1200x630 JPEG data URL for the share card. */
export async function bannerDataUrl(url: string | null) {
  if (!url) return null;
  try {
    let buf: Buffer | null = null;
    const local = url.match(/^\/uploads\/([a-f0-9]{32}\.webp)$/);
    if (local && UPLOAD_NAME_RE.test(local[1])) buf = await readFile(path.join(UPLOAD_DIR, local[1]));
    else if (await isSafePublicUrl(url)) {
      const res = await fetch(url, { signal: AbortSignal.timeout(6000), redirect: "error" }); // no redirects (could point inside)
      const len = Number(res.headers.get("content-length") || 0);
      if (res.ok && (!len || len < 12_000_000)) buf = Buffer.from(await res.arrayBuffer());
    }
    if (!buf) return null;
    const jpg = await sharp(buf, { limitInputPixels: 50_000_000 }).resize(OG_SIZE.width, OG_SIZE.height, { fit: "cover" }).jpeg({ quality: 78 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Rupee sign drawn as a vector (the bundled font may not contain "₹"). */
export function Rupee({ size = 30, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3h12" /><path d="M6 8h12" /><path d="m6 13 8.5 8" /><path d="M6 13h3" /><path d="M9 13c6.667 0 6.667-10 0-10" />
    </svg>
  );
}

export function LogoMark({ size = 56 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ width: size, height: size, borderRadius: size * 0.28, background: "linear-gradient(135deg,#8b5cf6,#d946ef,#ec4899)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" />
        </svg>
      </div>
      <span style={{ fontSize: size * 0.62, color: "#fff", letterSpacing: -1 }}>Tixora</span>
    </div>
  );
}
