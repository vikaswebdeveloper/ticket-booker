import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.SITE_URL || "http://localhost:3000";
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/business/admin", "/business/portal", "/business/scan", "/business/login", "/t/", "/manage-booking", "/api/"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
