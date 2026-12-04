"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { Select } from "@/components/ui/select";
import { LocateButton } from "./locate-button";
import { CITY_CHANGED, citySlug, rememberCity, stateOf } from "@/lib/cities";

export type Filters = { category: string; date: string; price: string; state: string; city: string; q: string };

type Props = {
  value: Filters; categories: string[]; cities: string[]; dates: [string, string][]; prices: [string, string][];
  count: number; children: React.ReactNode;
  /** listing path; a chosen city always goes to its own page /events/<city> */
  basePath?: string;
};

/**
 * /events layout: filters in a sticky left sidebar on desktop, a "Filters" button + slide-in drawer on phones.
 * Every change updates the URL (?category=&date=&price=&city=&q=) so results are shareable.
 * The chosen city is remembered on this device (cookie) and used as the default next time.
 */
export function EventFilters({ value, categories, cities, dates, prices, count, children, basePath = "/events" }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(value.q);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const apply = (next: Partial<Filters>) => {
    const { city, state, ...rest } = { ...value, q, ...next };
    // a city has its own page; a whole state is ?state= on the listing (the city implies its state)
    const path = city ? `/events/${citySlug(city)}` : basePath;
    const qs = new URLSearchParams(Object.entries({ ...rest, state: city ? "" : state }).filter(([, v]) => v) as [string, string][]).toString();
    start(() => router.replace(qs ? `${path}?${qs}` : path, { scroll: false }));
  };
  const shownState = value.state || (value.city ? stateOf(value.city) : "");
  const states = [...new Set(cities.map(stateOf))].sort((a, b) => (a === "Other" ? 1 : b === "Other" ? -1 : a.localeCompare(b)));
  const setState = (state: string) => apply({ state, city: "" }); // whole state
  const setCity = (city: string) => {
    if (!city) { apply({ city: "", state: shownState }); return; } // "All cities in <state>"
    rememberCity(city);
    window.dispatchEvent(new CustomEvent(CITY_CHANGED, { detail: city }));
    apply({ city });
  };

  // search: apply 400ms after the visitor stops typing
  useEffect(() => {
    if (q === value.q) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ q: q.trim() }), 400);
    return () => clearTimeout(timer.current);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  // drawer: Esc closes, page behind does not scroll
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  // the city is not a "filter" (it is always set), so it is not counted and "Clear all" keeps it
  const active = [value.category, value.date, value.price, value.q].filter(Boolean).length;
  const opt = (list: [string, string][], any: string) => [{ value: "", label: any }, ...list.map(([v, l]) => ({ value: v, label: l }))];
  const clearAll = () => { setQ(""); start(() => router.replace(value.city ? `/events/${citySlug(value.city)}` : basePath, { scroll: false })); };

  const body = (
    <div className="space-y-3.5 [&_.input]:py-2 [&_.input]:text-sm [&_.label]:mb-1 [&_.label]:text-xs">
      <form role="search" onSubmit={(e) => { e.preventDefault(); clearTimeout(timer.current); apply({ q: q.trim() }); }} className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value.slice(0, 80))} placeholder="Search events or venues" aria-label="Search events" className="input pl-10" />
      </form>
      <div><p className="label">Category</p>
        <Select ariaLabel="Category" value={value.category} onChange={(v) => apply({ category: v })} options={opt(categories.map((c) => [c, c]), "All categories")} />
      </div>
      <div><p className="label">Date</p>
        <Select ariaLabel="Date" value={value.date} onChange={(v) => apply({ date: v })} options={opt(dates, "Any date")} />
      </div>
      <div><p className="label">Price</p>
        <Select ariaLabel="Price" value={value.price} onChange={(v) => apply({ price: v })} options={opt(prices, "Any price")} />
      </div>
      <div><p className="label">State</p>
        <Select ariaLabel="State" value={shownState} onChange={setState} placeholder="Choose state" options={states.map((st) => ({ value: st, label: st }))} />
      </div>
      <div><p className="label">City</p>
        <Select ariaLabel="City" value={value.city} onChange={setCity} placeholder="Choose city"
          options={[...(shownState ? [{ value: "", label: `All cities in ${shownState}` }] : []), ...cities.filter((c) => !shownState || stateOf(c) === shownState).map((c) => ({ value: c, label: c }))]} />
        <LocateButton cities={cities} onCity={setCity} className="pt-2" />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-sm">
        <span className="flex items-center gap-2 text-slate-400">{pending && <Loader2 className="size-3.5 animate-spin" />}{active ? `${active} filter${active === 1 ? "" : "s"} applied` : "No filters"}</span>
        {active > 0 && <button type="button" onClick={clearAll} className="flex items-center gap-1 font-medium text-fuchsia-300 hover:text-fuchsia-200"><X className="size-3.5" />Clear all</button>}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside aria-label="Filters" className="hidden lg:block">
        <div className="card panel-scroll sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overscroll-contain p-4">
          <p className="mb-3 flex items-center gap-2 font-display font-semibold text-white"><SlidersHorizontal className="size-4 text-fuchsia-300" />Filters</p>
          {body}
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mb-6 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary lg:hidden">
            <SlidersHorizontal className="size-4" />Filters{active > 0 && <span className="rounded-full bg-fuchsia-600 px-1.5 text-xs text-snow">{active}</span>}
          </button>
          <p className="text-sm text-slate-400" aria-live="polite">
            {count} event{count === 1 ? "" : "s"}{value.category ? ` in ${value.category}` : ""}{value.city ? ` · ${value.city}` : value.state ? ` · ${value.state}` : ""}
          </p>
        </div>
        {children}
      </div>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="animate-fade-in absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="animate-slide-in-left absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col border-r border-white/10 bg-ink-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <p className="flex items-center gap-2 font-display font-semibold text-white"><SlidersHorizontal className="size-4 text-fuchsia-300" />Filters</p>
              <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost p-1.5" aria-label="Close filters"><X className="size-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{body}</div>
            <div className="border-t border-white/10 p-4">
              <button type="button" onClick={() => setOpen(false)} className="btn btn-primary w-full">Show {count} event{count === 1 ? "" : "s"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
