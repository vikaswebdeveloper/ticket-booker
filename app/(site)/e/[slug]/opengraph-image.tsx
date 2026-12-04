import { ImageResponse } from "next/og";
import sharp from "sharp";
import { db } from "@/lib/db";
import { formatDate, formatTime } from "@/lib/utils";
import { bannerDataUrl, LogoMark, OG_SIZE, Rupee } from "@/lib/og";

export const runtime = "nodejs";
export const size = OG_SIZE;
export const contentType = "image/jpeg";
export const alt = "Event tickets on Tixora";

/** Share card shown when an event link is posted on WhatsApp, Instagram, X, LinkedIn... */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await db.event.findUnique({ where: { slug }, include: { ticketTypes: { select: { price: true } } } });
  const visible = e && (e.status === "PUBLISHED" || e.status === "CANCELLED");
  const banner = visible ? await bannerDataUrl(e!.bannerUrl) : null;
  const min = visible && e!.ticketTypes.length ? Math.min(...e!.ticketTypes.map((t) => t.price)) : null;

  const png = await new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "linear-gradient(135deg,#4c1d95,#86198f 55%,#9d174d)", fontFamily: "Geist" }}>
        {banner && <img src={banner} width={1200} height={630} style={{ position: "absolute", inset: 0, objectFit: "cover" }} alt="" />}
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(90deg, rgba(7,6,13,0.92) 0%, rgba(7,6,13,0.72) 55%, rgba(7,6,13,0.25) 100%)" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", width: "100%" }}>
          <LogoMark size={52} />
          {visible ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 900 }}>
              <div style={{ display: "flex", gap: 12 }}>
                <span style={{ fontSize: 24, color: "#f5d0fe", background: "rgba(217,70,239,0.25)", border: "2px solid rgba(240,171,252,0.5)", borderRadius: 999, padding: "6px 20px" }}>{e!.category}</span>
                {e!.status === "CANCELLED" && <span style={{ fontSize: 24, color: "#fff", background: "#dc2626", borderRadius: 999, padding: "6px 20px" }}>CANCELLED</span>}
              </div>
              <div style={{ fontSize: e!.title.length > 32 ? 64 : 80, color: "#fff", lineHeight: 1.05, letterSpacing: -2 }}>{e!.title}</div>
              <div style={{ fontSize: 30, color: "#e2e8f0" }}>
                {`${formatDate(e!.startDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · ${formatTime(e!.startDate)} IST`}
              </div>
              <div style={{ fontSize: 30, color: "#cbd5e1" }}>{`${e!.venue}, ${e!.city}`}</div>
            </div>
          ) : (
            <div style={{ fontSize: 72, color: "#fff", lineHeight: 1.1, letterSpacing: -2, maxWidth: 900 }}>Event tickets with instant QR check-in</div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {visible && e!.status !== "CANCELLED" && min !== null && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 32, color: "#fff", background: "linear-gradient(90deg,#7c3aed,#c026d3,#ec4899)", borderRadius: 18, padding: "12px 26px" }}>
                {min === 0 ? "Free entry" : <><span>Tickets from</span><Rupee size={30} /><span>{min.toLocaleString("en-IN")}</span></>}
              </div>
            )}
            <span style={{ fontSize: 26, color: "#cbd5e1" }}>Book online · QR tickets</span>
          </div>
        </div>
      </div>
    ),
    size,
  ).arrayBuffer();
  // photos make PNGs ~1 MB; WhatsApp & co. prefer small previews → send a compressed JPEG (~100-200 KB)
  const jpg = await sharp(Buffer.from(png)).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=3600" } });
}
