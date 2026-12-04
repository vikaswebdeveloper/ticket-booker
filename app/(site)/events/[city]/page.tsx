import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventsListing, type Search } from "../listing";
import { RememberCity } from "@/components/site/remember-city";
import { citiesWithEvents } from "@/lib/public-cache";
import { KNOWN_CITIES, citySlug } from "@/lib/cities";

export const dynamic = "force-dynamic";

/** /events/<city> -> the city's proper name (cities with events first, then any city we know). */
async function cityFromSlug(slug: string) {
  const names = [...(await citiesWithEvents()).map((c) => c.name), ...KNOWN_CITIES()];
  return names.find((n) => citySlug(n) === slug.toLowerCase()) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const city = await cityFromSlug((await params).city);
  if (!city) return { title: "Page not found", robots: { index: false } };
  return {
    title: `Events in ${city}`,
    description: `Concerts, comedy, workshops, sports and conferences happening in ${city}. Book in seconds and get your QR ticket instantly.`,
    alternates: { canonical: `/events/${citySlug(city)}` },
  };
}

/** City landing page (good for search): the events list with that city applied. */
export default async function CityEventsPage({ params, searchParams }: { params: Promise<{ city: string }>; searchParams: Promise<Search> }) {
  const city = await cityFromSlug((await params).city);
  if (!city) notFound();
  return (
    <>
      <RememberCity city={city} />
      <EventsListing raw={await searchParams} fixedCity={city} />
    </>
  );
}
