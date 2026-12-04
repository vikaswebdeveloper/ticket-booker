"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import { LocateButton } from "./locate-button";
import { CITY_CHANGED, OPEN_CITY_PICKER, citySlug, readCity, rememberCity, stateOf } from "@/lib/cities";
import { cn } from "@/lib/utils";

export type CityCount = { name: string; count: number };

/** Pages where a city is compulsory. City pages, event, ticket, manage-booking and legal pages never ask. */
const needsCity = (path: string) => path === "/" || path === "/events"; // /events/<city> pages already name a city

/**
 * "Select your city" dialog. Opens by itself on the home and events pages until the visitor picks a
 * city (it cannot be dismissed then), and from the navbar city button to switch city later.
 */
export function CityPicker({ cities }: { cities: CityCount[] }) {
  return <Suspense fallback={null}><Picker cities={cities} /></Suspense>;
}

function Picker({ cities }: { cities: CityCount[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [q, setQ] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const valid = cities.some((c) => c.name === current);
  const locked = !valid; // no city yet -> must choose

  useEffect(() => {
    const c = readCity();
    setCurrent(c);
    if (cities.length && needsCity(pathname) && !cities.some((x) => x.name === c)) setOpen(true);
  }, [pathname, cities]);

  useEffect(() => {
    const show = () => cities.length && setOpen(true);
    window.addEventListener(OPEN_CITY_PICKER, show);
    return () => window.removeEventListener(OPEN_CITY_PICKER, show);
  }, [cities.length]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !locked) setOpen(false); };
    document.addEventListener("keydown", onKey);
    setTimeout(() => search.current?.focus(), 50);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); };
  }, [open, locked]);

  const pick = (city: string) => {
    rememberCity(city);
    setCurrent(city);
    setOpen(false);
    setQ("");
    window.dispatchEvent(new CustomEvent(CITY_CHANGED, { detail: city }));
    if (pathname === "/events" || pathname.startsWith("/events/")) {
      const next = new URLSearchParams(params.toString());
      next.delete("city");
      const qs = next.toString();
      router.replace(`/events/${citySlug(city)}${qs ? `?${qs}` : ""}`, { scroll: false });
    } else router.refresh();
  };

  // search matches the city or its state; results are grouped by state (busiest state first)
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const hits = s ? cities.filter((c) => c.name.toLowerCase().includes(s) || stateOf(c.name).toLowerCase().includes(s)) : cities;
    const byState = new Map<string, CityCount[]>();
    for (const c of hits) byState.set(stateOf(c.name), [...(byState.get(stateOf(c.name)) ?? []), c]);
    const total = (list: CityCount[]) => list.reduce((n, c) => n + c.count, 0);
    return [...byState].sort((a, b) => (a[0] === "Other" ? 1 : b[0] === "Other" ? -1 : total(b[1]) - total(a[1])));
  }, [q, cities]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="city-picker-title">
      <div className="animate-fade-in absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !locked && setOpen(false)} />
      <div className="animate-pop relative w-full max-w-lg rounded-3xl border border-white/10 bg-ink-900 p-6 shadow-2xl sm:p-8">
        {!locked && (
          <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost absolute right-4 top-4 p-1.5" aria-label="Close"><X className="size-5" /></button>
        )}
        <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-pink-500/25 ring-1 ring-white/10"><MapPin className="size-6 text-fuchsia-300" /></span>
        <h2 id="city-picker-title" className="mt-4 font-display text-2xl font-bold text-white">Select your city</h2>
        <p className="mt-1 text-sm text-slate-400">We&apos;ll show you events happening near you. You can change it anytime.</p>

        <div className="mt-5 rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/5 px-4 py-3">
          <LocateButton cities={cities.map((c) => c.name)} onCity={pick} />
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <input ref={search} value={q} onChange={(e) => setQ(e.target.value.slice(0, 40))} placeholder="Search city or state" aria-label="Search city or state" className="input pl-10" />
        </div>

        <div className="panel-scroll mt-4 max-h-72 space-y-4 overflow-y-auto overscroll-contain pr-1">
          {groups.map(([state, list]) => (
            <div key={state}>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{state}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {list.map((c) => (
                  <button key={c.name} type="button" onClick={() => pick(c.name)}
                    className={cn("rounded-xl border px-3 py-3 text-left transition", c.name === current ? "border-fuchsia-400/60 bg-fuchsia-500/15" : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]")}>
                    <span className="block truncate font-medium text-white">{c.name}</span>
                    <span className="text-xs text-slate-400">{c.count} event{c.count === 1 ? "" : "s"}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          {groups.length === 0 && <p className="py-4 text-center text-sm text-slate-500">No events in a city or state like that yet.</p>}
        </div>
      </div>
    </div>
  );
}
