import Link from "next/link";
import { ArrowRight, CalendarX } from "lucide-react";
import { upcomingEvents } from "@/lib/public-cache";
import { EventCard } from "@/components/site/event-card";
import { FeaturedCarousel, type FeaturedSlide } from "@/components/site/featured-carousel";
import { Reveal } from "@/components/motion/reveal";
import { formatDate, formatINR } from "@/lib/utils";
import { cookies } from "next/headers";
import { CityBar } from "@/components/site/city-bar";
import { CITY_COOKIE, cityFromCookie } from "@/lib/cities";

export const dynamic = "force-dynamic";

/** Customer home: city bar, featured slider, then one row per event type with an "All events" link to the filtered list.
 *  When the visitor has a city (remembered on their device), that city's events come first everywhere. */
export default async function Home() {
  const upcoming = await upcomingEvents();
  const cities = [...new Set(upcoming.map((e) => e.city))].sort();
  const remembered = cityFromCookie((await cookies()).get(CITY_COOKIE)?.value);
  const city = cities.includes(remembered) ? remembered : "";
  // stable sort: the visitor's city first, each part still by date
  const events = city ? [...upcoming.filter((e) => e.city === city), ...upcoming.filter((e) => e.city !== city)] : upcoming;

  const slides: FeaturedSlide[] = events.slice(0, 5).map((e) => {
    const prices = e.ticketTypes.map((t) => t.price);
    const min = prices.length ? Math.min(...prices) : null;
    return {
      slug: e.slug, title: e.title, tagline: e.tagline, category: e.category, bannerUrl: e.bannerUrl,
      when: formatDate(e.startDate, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }),
      place: `${e.venue}, ${e.city}`,
      from: min === null ? null : min === 0 ? "Free entry" : `From ${formatINR(min)}`,
    };
  });

  // event types in order of their soonest event
  const groups = new Map<string, typeof events>();
  for (const e of events) groups.set(e.category, [...(groups.get(e.category) ?? []), e]);

  return (
    <div className="container-x pb-24 pt-24 sm:pt-28">
      {events.length === 0 ? (
        <div className="card mx-auto mt-10 max-w-md p-12 text-center">
          <CalendarX className="mx-auto size-10 text-slate-500" />
          <p className="mt-4 text-slate-400">New events are coming soon - stay tuned!</p>
        </div>
      ) : (
        <>
          {city && <div className="animate-fade-up mb-5"><CityBar city={city} /></div>}
          <div className="animate-fade-up"><FeaturedCarousel slides={slides} /></div>

          {[...groups].map(([category, list]) => (
            <section key={category} aria-labelledby={`cat-${category}`} className="mt-14">
              <Reveal className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-slate-400">{list.length} upcoming{city && list.some((e) => e.city === city) ? ` · ${list.filter((e) => e.city === city).length} in ${city}` : ""}</p>
                  <h2 id={`cat-${category}`} className="mt-1 truncate font-display text-2xl font-bold text-white sm:text-3xl">{category}</h2>
                </div>
                <Link href={`/events?category=${encodeURIComponent(category)}`} className="btn btn-secondary group shrink-0">
                  All events <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </Link>
              </Reveal>
              {/* phones: swipe sideways; tablet and up: grid */}
              <div className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
                {list.slice(0, 3).map((e, i) => (
                  <Reveal key={e.slug} delay={i * 100} className="h-full w-[85%] shrink-0 snap-start sm:w-auto">
                    <EventCard event={e} />
                  </Reveal>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
