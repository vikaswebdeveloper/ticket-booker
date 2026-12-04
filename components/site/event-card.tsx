import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { formatDate, formatINR } from "@/lib/utils";
import { SmartImage } from "@/components/smart-image";

export type EventCardData = {
  slug: string;
  title: string;
  tagline: string | null;
  category: string;
  startDate: Date;
  venue: string;
  city: string;
  bannerUrl: string | null;
  ticketTypes: { price: number; quantity?: number; sold?: number }[];
};

export function EventBanner({ url, title, className = "", lazy = true, sizes = "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" }: { url: string | null; title: string; className?: string; lazy?: boolean; sizes?: string }) {
  if (url) {
    return <div className="relative h-full w-full"><SmartImage src={url} alt={title} sizes={sizes} priority={!lazy} className={className} /></div>;
  }
  return (
    <div className={`relative h-full w-full overflow-hidden bg-gradient-to-br from-violet-700 via-fuchsia-700 to-pink-600 ${className}`}>
      <div className="glow -right-10 -top-10 size-48 bg-white/30 blur-2xl" />
      <div className="glow -bottom-16 left-10 size-56 bg-cyan-400/50 blur-3xl" />
      <span className="absolute bottom-4 left-5 font-display text-2xl font-bold text-snow/90">{title}</span>
    </div>
  );
}

export function EventCard({ event }: { event: EventCardData }) {
  const prices = event.ticketTypes.map((t) => t.price);
  const min = prices.length ? Math.min(...prices) : null;
  const d = new Date(event.startDate);
  const left = event.ticketTypes.reduce((s, t) => s + ((t.quantity ?? 0) - (t.sold ?? 0)), 0);
  const fewLeft = event.ticketTypes[0]?.quantity !== undefined && left > 0 && left <= 50;
  return (
    <Link href={`/e/${event.slug}`} className="card card-hover group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[16/9] overflow-hidden">
        <EventBanner url={event.bannerUrl} title={event.title} className="transition duration-700 ease-out group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition duration-500 group-hover:opacity-100" />
        <span className="badge absolute left-4 top-4 border-white/20 bg-black/40 text-snow backdrop-blur">{event.category}</span>
        <div className="absolute right-4 top-4 rounded-xl bg-black/45 px-3 py-1.5 text-center text-snow backdrop-blur transition duration-300 group-hover:scale-110">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-snow/80">{formatDate(d, { month: "short" })}</p>
          <p className="font-display text-xl font-bold leading-none">{formatDate(d, { day: "numeric" })}</p>
        </div>
        {fewLeft && <span className="badge absolute bottom-4 left-4 border-amber-400/40 bg-amber-500/80 text-snow">🔥 Only {left} left</span>}
        <span className="absolute bottom-4 right-4 grid size-10 translate-y-3 place-items-center rounded-full bg-snow text-[#0f0d1a] opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="size-5" />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-fuchsia-300">
          <CalendarDays className="size-4" /> {formatDate(d, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
        </div>
        <h3 className="mt-2 font-display text-lg font-semibold text-white transition group-hover:text-fuchsia-200">{event.title}</h3>
        {event.tagline && <p className="mt-1 line-clamp-2 text-sm text-slate-400">{event.tagline}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm">
          <span className="flex min-w-0 items-center gap-1.5 text-slate-400"><MapPin className="size-4 shrink-0" /><span className="truncate">{event.venue}, {event.city}</span></span>
          {min !== null && <span className="shrink-0 font-semibold text-white">{min === 0 ? "Free" : `From ${formatINR(min)}`}</span>}
        </div>
      </div>
    </Link>
  );
}
