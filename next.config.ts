import type { NextConfig } from "next";
import { networkInterfaces } from "os";

// Development only: allow opening `npm run dev` from other devices on your Wi-Fi/LAN
// (e.g. http://172.16.10.163:3000 on a phone). Uses this computer's own IPv4 addresses.
const lanAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n && n.family === "IPv4" && !n.internal)
  .map((n) => n!.address);

const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Origin-Agent-Cluster", value: "?1" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  {
    key: "Permissions-Policy",
    value: 'camera=(self), microphone=(), geolocation=(self), usb=(), magnetometer=(), gyroscope=(), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com"), browsing-topics=()',
  },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false, // don't write AGENTS.md into the project
  // the e2e test server builds into its own folder so it can run next to your dev server
  distDir: process.env.NEXT_DIST_DIR || ".next",
  allowedDevOrigins: lanAddresses,
  experimental: { serverActions: { bodySizeLimit: "512kb" } },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [70, 75],
    localPatterns: [{ pathname: "/uploads/**" }],
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
    minimumCacheTTL: 2678400, // 31 days - uploads never change (new upload = new file name)
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // everything for organizers, staff and clients lives under /business - keep old links working
  async redirects() {
    return [
      ...["features", "pricing", "about", "contact"].map((p) => ({ source: `/${p}`, destination: `/business/${p}`, permanent: true })),
      ...["admin", "portal", "scan", "login"].flatMap((p) => [
        { source: `/${p}`, destination: `/business/${p}`, permanent: true },
        { source: `/${p}/:path*`, destination: `/business/${p}/:path*`, permanent: true },
      ]),
    ];
  },
};

export default nextConfig;
