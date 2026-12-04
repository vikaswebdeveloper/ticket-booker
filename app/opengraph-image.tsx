import { ImageResponse } from "next/og";
import { LogoMark, OG_SIZE } from "@/lib/og";

export const runtime = "nodejs";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Tixora - event ticketing with instant QR check-in";

/** Default share card for the website (Home, Pricing, About, ...). */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "linear-gradient(135deg,#07060d 0%,#2e1065 55%,#701a75 100%)", fontFamily: "Geist" }}>
        <LogoMark size={56} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 88, color: "#fff", letterSpacing: -3, lineHeight: 1.02 }}>Sell tickets.</span>
          <span style={{ fontSize: 88, color: "#f0abfc", letterSpacing: -3, lineHeight: 1.02 }}>Scan guests in.</span>
          <span style={{ fontSize: 88, color: "#fff", letterSpacing: -3, lineHeight: 1.02 }}>Done.</span>
        </div>
        <span style={{ fontSize: 30, color: "#cbd5e1" }}>Beautiful event pages · QR tickets · 1-second check-in</span>
      </div>
    ),
    size,
  );
}
