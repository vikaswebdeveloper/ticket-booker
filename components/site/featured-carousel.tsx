"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { EventBanner } from "./event-card";
import { cn } from "@/lib/utils";

export type FeaturedSlide = {
  slug: string; title: string; tagline: string | null; category: string; bannerUrl: string | null;
  when: string; place: string; from: string | null;
};

/** Big banner slider at the top of the customer home (auto-advances, swipe, arrows, dots, keyboard). */
export function FeaturedCarousel({ slides }: { slides: FeaturedSlide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const startX = useRef<number | null>(null);
  const n = slides.length;
  const go = useCallback((to: number) => setI(((to % n) + n) % n), [n]);
  useEffect(() => { if (i >= n) setI(0); }, [i, n]); // slides changed (e.g. another city picked)

  useEffect(() => {
    if (n < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, paused]);

  if (!n) return null;
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured events"
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(i - 1); if (e.key === "ArrowRight") go(i + 1); }}
      onPointerDown={(e) => { startX.current = e.clientX; }}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current; startX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
      }}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-white/10 bg-ink-900 shadow-2xl shadow-black/40 sm:aspect-[16/9] lg:aspect-[21/8]">
        {slides.map((s, k) => (
          <div
            key={s.slug}
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} of ${n}: ${s.title}`}
            aria-hidden={k !== i}
            className={cn("absolute inset-0 transition-opacity duration-700 ease-out", k === i ? "z-10 opacity-100" : "pointer-events-none opacity-0")}
          >
            <EventBanner url={s.bannerUrl} title="" lazy={k !== 0} sizes="(min-width: 1280px) 1200px, 100vw" className={cn("transition-transform duration-[6000ms] ease-out", k === i ? "scale-105" : "scale-100")} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/5 sm:bg-gradient-to-r sm:from-black/85 sm:via-black/45 sm:to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:inset-y-0 sm:flex sm:max-w-xl sm:flex-col sm:justify-end sm:p-10 lg:max-w-2xl lg:p-12">
              <span className="badge w-fit border-white/20 bg-white/10 text-snow backdrop-blur">{s.category}</span>
              <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-snow sm:text-4xl lg:text-5xl">{s.title}</h2>
              {s.tagline && <p className="mt-2 line-clamp-2 text-sm text-snow/80 sm:text-base">{s.tagline}</p>}
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-snow/85">
                <span className="flex items-center gap-1.5"><CalendarDays className="size-4" />{s.when}</span>
                <span className="flex min-w-0 items-center gap-1.5"><MapPin className="size-4 shrink-0" /><span className="truncate">{s.place}</span></span>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link href={`/e/${s.slug}`} tabIndex={k === i ? 0 : -1} className="btn btn-primary group px-6 py-3">
                  Book tickets <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </Link>
                {s.from && <span className="text-sm text-snow/80">{s.from}</span>}
              </div>
            </div>
          </div>
        ))}

        {n > 1 && (
          <>
            <button type="button" onClick={() => go(i - 1)} aria-label="Previous event" className="absolute left-3 top-1/2 z-20 hidden size-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-snow backdrop-blur transition hover:bg-black/60 sm:grid">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => go(i + 1)} aria-label="Next event" className="absolute right-3 top-1/2 z-20 hidden size-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-snow backdrop-blur transition hover:bg-black/60 sm:grid">
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>

      {n > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          {slides.map((s, k) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => go(k)}
              aria-label={`Show ${s.title}`}
              aria-current={k === i}
              className={cn("h-2 rounded-full transition-all duration-300", k === i ? "w-8 bg-fuchsia-400" : "w-2 bg-white/25 hover:bg-white/50")}
            />
          ))}
        </div>
      )}
    </section>
  );
}
