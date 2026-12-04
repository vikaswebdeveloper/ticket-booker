import { CalendarX } from "lucide-react";
import { listedEvents } from "@/lib/public-cache";
import { PageHero } from "@/components/site/page-hero";
import { EventCard } from "@/components/site/event-card";
import { EventFilters, type Filters } from "@/components/site/event-filters";
import { Reveal } from "@/components/motion/reveal";
import { EVENT_CATEGORIES } from "@/lib/categories";
import { CITY_COOKIE, cityFromCookie, stateOf } from "@/lib/cities";
import { cookies } from "next/headers";
import { DATE_FILTERS, PRICE_FILTERS, dateRange, priceMatches, type DateFilter, type PriceFilter } from "@/lib/public-events";

export type Search = Record<"category" | "date" | "price" | "state" | "city" | "q", string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : ""); // repeated params are ignored

/** Events list with the filter sidebar. `fixedCity` = a /events/<city> page (that city is always applied). */
export async function EventsListing({ raw, fixedCity }: { raw: Search; fixedCity?: string }) {
  const all = await listedEvents();
  const categories: string[] = [...EVENT_CATEGORIES];
  const cities = [...new Set([...all.map((e) => e.city), ...(fixedCity ? [fixedCity] : [])])].sort();

  // only accept known values; anything else is ignored
  const remembered = cityFromCookie((await cookies()).get(CITY_COOKIE)?.value);
  const sp = { category: one(raw.category), date: one(raw.date), price: one(raw.price), state: one(raw.state), city: one(raw.city), q: one(raw.q) };
  const states = [...new Set(cities.map(stateOf))];
  const state = !fixedCity && states.includes(sp.state) ? sp.state : "";
  const f: Filters = {
    category: sp.category && categories.includes(sp.category) ? sp.category : "",
    date: sp.date && Object.hasOwn(DATE_FILTERS, sp.date) ? sp.date : "",
    price: sp.price && Object.hasOwn(PRICE_FILTERS, sp.price) ? sp.price : "",
    // no ?city= in the URL: use the city remembered on this device (if it still has events)
    state,
    // no ?city= in the URL: a chosen state shows the whole state, else the city remembered on this device
    city: fixedCity ?? (sp.city ? (cities.includes(sp.city) ? sp.city : "") : state ? "" : remembered && cities.includes(remembered) ? remembered : ""),
    q: sp.q.trim().slice(0, 80),
  };

  if (f.city) f.state = ""; // a city already implies its state
  const range = f.date ? dateRange(f.date as DateFilter) : null;
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const events = all.filter((e) => {
    if (f.category && e.category !== f.category) return false;
    if (f.city && e.city !== f.city) return false;
    if (!f.city && f.state && stateOf(e.city) !== f.state) return false;
    if (range && (e.startDate < range[0] || e.startDate >= range[1])) return false;
    if (f.price) {
      const prices = e.ticketTypes.map((t) => t.price);
      if (!priceMatches(f.price as PriceFilter, prices.length ? Math.min(...prices) : null)) return false;
    }
    if (words.length) {
      const hay = `${e.title} ${e.tagline ?? ""} ${e.venue} ${e.city} ${e.category}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  return (
    <>
      <PageHero
        eyebrow={f.category || "Live events"}
        title={fixedCity ? <>Events in <span className="gradient-text">{fixedCity}</span></> : <>Find your next <span className="gradient-text">experience</span></>}
        subtitle="Concerts, conferences, workshops and more - book in seconds and get your QR ticket instantly."
      />
      <section className="container-x pb-24">
        <EventFilters
          value={f}
          categories={categories}
          cities={cities}
          dates={Object.entries(DATE_FILTERS)}
          prices={Object.entries(PRICE_FILTERS)}
          count={events.length}
          basePath="/events"
        >
          {events.length === 0 ? (
            <div className="card p-12 text-center">
              <CalendarX className="mx-auto size-10 text-slate-500" />
              <p className="mt-4 text-slate-400">{f.category && Object.values(f).filter(Boolean).length === 1 ? `No ${f.category} events right now. Check back soon!` : all.length ? "No events match these filters. Try clearing some." : "No upcoming events right now. Check back soon!"}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {events.map((e, i) => <Reveal key={e.slug} delay={(i % 3) * 120} className="h-full"><EventCard event={e} /></Reveal>)}
            </div>
          )}
        </EventFilters>
      </section>
    </>
  );
}
