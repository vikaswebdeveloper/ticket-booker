import { site } from "@/lib/site";

/** RFC 9116 security contact, so researchers know where to report a vulnerability. */
export function GET() {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const expires = new Date(Date.now() + 365 * 86400000).toISOString();
  const body = [
    `Contact: mailto:${site.legal.supportEmail}`,
    `Expires: ${expires}`,
    `Preferred-Languages: en, hi`,
    `Canonical: ${base}/.well-known/security.txt`,
    `Policy: ${base}/terms`,
  ].join("\n");
  return new Response(body + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
