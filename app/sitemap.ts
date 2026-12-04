import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { citiesWithEvents } from "@/lib/public-cache";
import { citySlug } from "@/lib/cities";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL || "http://localhost:3000";
  const pages = ["", "/events", "/manage-booking", "/business", "/business/features", "/business/solutions", "/business/pricing", "/business/about", "/business/contact", "/terms", "/privacy", "/refund-policy", "/delivery-policy"];
  const events = await db.event.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } });
  const cities = await citiesWithEvents();
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const })),
    ...cities.map((c) => ({ url: `${base}/events/${citySlug(c.name)}`, changeFrequency: "daily" as const })),
    ...events.map((e) => ({ url: `${base}/e/${e.slug}`, lastModified: e.updatedAt, changeFrequency: "daily" as const })),
  ];
}
