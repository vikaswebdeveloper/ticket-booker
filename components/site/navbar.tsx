"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, LayoutDashboard, LogIn, MapPin, Menu, ScanLine, X } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { TOP_CATEGORIES } from "@/lib/categories";
import { CITY_CHANGED, openCityPicker, readCity } from "@/lib/cities";
import { BUSINESS_MENU } from "./business-menu";
import { NavDropdown } from "./nav-dropdown";

export type SiteVariant = "customer" | "business";

type NavLink = { href: string; label: string; category?: string; date?: string };

/** Customer site: "This weekend" + the top event types. (The business site uses BUSINESS_MENU.) */
function customerLinks(): NavLink[] {
  return [{ href: "/events?date=weekend", label: "This weekend", date: "weekend" }, ...TOP_CATEGORIES.map((c) => ({ href: `/events?category=${encodeURIComponent(c)}`, label: c, category: c }))];
}

/** Customer navbar: the visitor's city; opens the city picker to switch. */
function CityButton({ className }: { className?: string }) {
  const [city, setCity] = useState("");
  useEffect(() => {
    setCity(readCity());
    const onChange = (e: Event) => setCity((e as CustomEvent<string>).detail);
    window.addEventListener(CITY_CHANGED, onChange);
    return () => window.removeEventListener(CITY_CHANGED, onChange);
  }, []);
  return (
    <button type="button" onClick={openCityPicker} aria-label={city ? `City: ${city}. Change city` : "Select your city"}
      className={cn("flex min-w-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white", className)}>
      <MapPin className="size-4 shrink-0 text-fuchsia-300" /><span className="max-w-20 truncate sm:max-w-28">{city || "Select city"}</span><ChevronDown className="size-3.5 shrink-0 text-slate-500" />
    </button>
  );
}

/** Reads ?category= and ?date= (needs a Suspense boundary) and reports them up. */
function CategoryWatcher({ onChange }: { onChange: (v: { category: string | null; date: string | null }) => void }) {
  const params = useSearchParams();
  const c = params.get("category"), d = params.get("date");
  useEffect(() => onChange({ category: c, date: d }), [c, d, onChange]);
  return null;
}

export function Navbar({ role = null, variant = "customer" }: { role?: "owner" | "scanner" | "client" | null; variant?: SiteVariant }) {
  const biz = variant === "business";
  const links = biz ? [] : customerLinks();
  const [filter, setFilter] = useState<{ category: string | null; date: string | null }>({ category: null, date: null });
  const account = role === "owner"
    ? { href: "/business/admin", label: "Dashboard", icon: LayoutDashboard }
    : role === "scanner"
      ? { href: "/business/scan", label: "Scanner", icon: ScanLine }
      : role === "client"
        ? { href: "/business/portal", label: "My portal", icon: LayoutDashboard }
        : null;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pill, setPill] = useState<{ left: number; width: number; show: boolean }>({ left: 0, width: 0, show: false });
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (l: NavLink) => {
    if (biz) return pathname.startsWith(l.href);
    if (pathname !== "/events") return false;
    return l.date ? filter.date === l.date && !filter.category : l.category === filter.category;
  };

  const moveTo = (el: HTMLElement | null) => {
    if (!el || !linksRef.current) return setPill((p) => ({ ...p, show: false }));
    setPill({ left: el.offsetLeft, width: el.offsetWidth, show: true });
  };
  const resetToActive = () => moveTo(linksRef.current?.querySelector<HTMLElement>("[data-active='true']") ?? null);
  useEffect(() => { resetToActive(); }, [pathname, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 px-3 transition-all duration-500 ease-[cubic-bezier(.2,.7,.2,1)] print:hidden sm:px-4",
        scrolled ? "pt-2.5" : "pt-4",
      )}
    >
      {!biz && <Suspense fallback={null}><CategoryWatcher onChange={setFilter} /></Suspense>}
      <nav
        className={cn(
          "animate-fade-up mx-auto flex items-center justify-between gap-4 rounded-full border px-3 py-2 backdrop-blur-xl transition-all duration-500 sm:px-4",
          scrolled
            ? "max-w-5xl border-white/15 bg-ink-900/75 shadow-2xl shadow-black/30"
            : "max-w-6xl border-white/10 bg-ink-900/40 shadow-lg shadow-black/10",
        )}
      >
        <div className="min-w-0 pl-1"><Logo href={biz ? "/business" : "/"} tag={biz ? "Business" : undefined} /></div>

        <div ref={linksRef} className="relative hidden items-center lg:flex" onMouseLeave={resetToActive}>
          <span
            aria-hidden
            className={cn(
              "absolute inset-y-0 rounded-full bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 ring-1 ring-fuchsia-400/30 transition-all duration-300 ease-[cubic-bezier(.2,.7,.2,1)]",
              pill.show ? "opacity-100" : "opacity-0",
            )}
            style={{ left: pill.left, width: pill.width }}
          />
          {biz && BUSINESS_MENU.map((m) => {
            const active = !!(m.href ? pathname.startsWith(m.href) : m.base && pathname.startsWith(m.base));
            return m.items
              ? <NavDropdown key={m.label} entry={m} active={active} onHover={moveTo} />
              : (
                <Link key={m.label} href={m.href!} data-active={active} onMouseEnter={(e) => moveTo(e.currentTarget)}
                  className={cn("relative z-10 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors", active ? "text-white" : "text-slate-400 hover:text-white")}>
                  {m.label}
                </Link>
              );
          })}
          {links.map((l) => {
            const active = isActive(l);
            return (
              <Link
                key={l.href}
                href={l.href}
                data-active={active}
                onMouseEnter={(e) => moveTo(e.currentTarget)}
                className={cn(
                  "relative z-10 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  active ? "text-white" : "text-slate-400 hover:text-white",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {!biz && <CityButton />}
          <ThemeToggle />
          {biz && (
            <>
              {account
                ? <Link href={account.href} className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-slate-300 transition hover:text-white sm:flex"><account.icon className="size-4" />{account.label}</Link>
                : pathname !== "/business/login" && <Link href="/business/login" className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-300 transition hover:text-white sm:block">Log in</Link>}
              {pathname !== "/business/contact" && (
                <Link href="/business/contact" className="btn btn-primary group hidden rounded-full lg:inline-flex">
                  Launch event <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </Link>
              )}
            </>
          )}
          <button className="btn btn-ghost rounded-full p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            <Menu className={cn("size-6 transition-all duration-300", open ? "rotate-90 scale-0" : "rotate-0 scale-100")} />
            <X className={cn("absolute size-6 transition-all duration-300", open ? "rotate-0 scale-100" : "-rotate-90 scale-0")} />
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div
        className={cn(
          "mx-auto mt-2 max-w-6xl origin-top overflow-hidden rounded-3xl border border-white/10 bg-ink-900/95 backdrop-blur-xl transition-all duration-300 lg:hidden",
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
        )}
      >
        <div className="panel-scroll flex max-h-[calc(100dvh-6rem)] flex-col gap-1 overflow-y-auto overscroll-contain p-4">
          {links.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              style={{ transitionDelay: open ? `${i * 40}ms` : "0ms" }}
              className={cn(
                "rounded-xl px-4 py-3 font-medium transition-all duration-300",
                open ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0",
                isActive(l) ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white",
              )}
            >
              {l.label}
            </Link>
          ))}
          {biz && BUSINESS_MENU.map((m) => m.items ? (
            <div key={m.label} className="pt-2">
              <p className="px-4 pb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{m.label}</p>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                {m.items.map(({ href, title, icon: Icon }) => (
                  <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <Icon className="size-4 text-fuchsia-300" />{title}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <Link key={m.label} href={m.href!} className={cn("mt-2 rounded-xl px-4 py-2.5 text-sm font-semibold", pathname.startsWith(m.href!) ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white")}>{m.label}</Link>
          ))}
          {biz && (
            <div className="mt-3 grid grid-cols-2 gap-2 [&>*:only-child]:col-span-2">
              {account
                ? <Link href={account.href} className="btn btn-secondary"><account.icon className="size-4" />{account.label}</Link>
                : pathname !== "/business/login" && <Link href="/business/login" className="btn btn-secondary"><LogIn className="size-4" />Log in</Link>}
              {pathname !== "/business/contact" && <Link href="/business/contact" className="btn btn-primary">Launch event</Link>}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
