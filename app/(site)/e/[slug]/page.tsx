import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import {
  ArrowLeft, CalendarDays, CalendarPlus, ChevronDown, Clock, DoorOpen, Download, Eye, FileText, Hourglass, Images, Languages,
  ListChecks, Mail, MapPin, MessageCircleQuestion, Mic2, Navigation, Phone, Shirt, ShieldAlert, Sparkles, User, Users,
} from "lucide-react";
import { getOwner } from "@/lib/session";
import { formatDate, formatINR, formatTime } from "@/lib/utils";
import { eventExtras, AMENITIES } from "@/lib/event-extras";
import { googleCalendarUrl } from "@/lib/calendar";
import { EventBanner, EventCard } from "@/components/site/event-card";
import { AmenityIcon } from "@/components/site/amenity-icon";
import { Reveal } from "@/components/motion/reveal";
import { Countdown } from "@/components/event/countdown";
import { ShareBar } from "@/components/event/share-bar";
import { Gallery } from "@/components/event/gallery";
import { MobileBookBar } from "@/components/event/mobile-book-bar";
import { SmartImage, canOptimize } from "@/components/smart-image";
import { SectionNav } from "@/components/event/section-nav";
import { BookingForm } from "./booking-form";
import { cachedEvent, liveSeats, upcomingEvents } from "@/lib/public-cache";
import { WaitlistForm } from "./waitlist-form";

export const dynamic = "force-dynamic";

/** Cached event content + seat counts read fresh, so availability is always exact. */
async function getEvent(slug: string) {
  const event = await cachedEvent(slug);
  if (!event) return null;
  const seats = new Map((await liveSeats(event.id)).map((t) => [t.id, t]));
  return { ...event, ticketTypes: event.ticketTypes.map((t) => ({ ...t, sold: seats.get(t.id)?.sold ?? t.sold, quantity: seats.get(t.id)?.quantity ?? t.quantity })) };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = await cachedEvent(slug);
  if (!event) return {};
  // drafts are only previewable by the owner - don't leak their title/description to anyone else
  if (event.status !== "PUBLISHED" && event.status !== "CANCELLED" && !(await getOwner())) return { title: "Page not found", robots: { index: false } };
  return {
    title: event.title,
    description: event.tagline ?? event.description.slice(0, 160),
    openGraph: { title: event.title, description: event.tagline ?? undefined, type: "website" }, // image comes from ./opengraph-image.tsx
  };
}

function duration(start: Date, end: Date | null) {
  if (!end) return null;
  const mins = Math.round((end.getTime() - start.getTime()) / 60000);
  if (mins <= 0) return null;
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  return [d && `${d} day${d > 1 ? "s" : ""}`, h && `${h} hr${h > 1 ? "s" : ""}`, m && `${m} min`].filter(Boolean).join(" ");
}

function SectionTitle({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 font-display text-2xl font-bold text-white">
      <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500/20 to-pink-500/20 ring-1 ring-white/10"><Icon className="size-5 text-fuchsia-300" /></span>
      {children}
    </h2>
  );
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();
  const isCancelled = event.status === "CANCELLED";
  const isDraft = event.status !== "PUBLISHED" && !isCancelled;
  if (isDraft && !(await getOwner())) notFound();

  const h = await headers();
  const nonce = h.get("x-nonce") ?? undefined;
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost:3000"}`;
  const pageUrl = `${origin}/e/${event.slug}`;

  const x = eventExtras(event);
  const now = new Date();
  const ended = (event.endDate ?? event.startDate) < now;
  const closed = isCancelled ? "This event has been cancelled. All tickets have been refunded." : isDraft ? "Preview mode - booking opens once the event is published." : ended ? "This event has ended." : undefined;
  const organizer = event.client.company || event.client.name;
  const sold = event.ticketTypes.reduce((s, t) => s + t.sold, 0);
  const left = event.ticketTypes.reduce((s, t) => s + t.quantity - t.sold, 0);
  // "from ₹…" only counts tiers that are on sale right now
  const onSale = event.ticketTypes.filter((t) => (!t.salesStart || t.salesStart <= now) && (!t.salesEnd || t.salesEnd >= now) && t.quantity > t.sold);
  const prices = (onSale.length ? onSale : event.ticketTypes).map((t) => t.price);
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const dur = duration(event.startDate, event.endDate);
  const amenityLabel = (k: string) => AMENITIES.find((a) => a.key === k)?.label ?? k;
  const fullAddress = [event.venue, event.address, event.city].filter(Boolean).join(", ");

  const info = [
    { icon: CalendarDays, label: "Date", value: formatDate(event.startDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
    { icon: Clock, label: "Time", value: `${formatTime(event.startDate)}${event.endDate ? ` - ${formatTime(event.endDate)}` : ""} IST` },
    dur && { icon: Hourglass, label: "Duration", value: dur },
    event.gatesOpen && { icon: DoorOpen, label: "Gates open", value: event.gatesOpen },
    { icon: MapPin, label: "Venue", value: `${event.venue}, ${event.city}` },
    { icon: User, label: "Organized by", value: organizer },
    event.ageLimit && { icon: ShieldAlert, label: "Age limit", value: event.ageLimit },
    event.language && { icon: Languages, label: "Language", value: event.language },
    event.dressCode && { icon: Shirt, label: "Dress code", value: event.dressCode },
  ].filter(Boolean) as { icon: React.ElementType; label: string; value: string }[];

  const nav = [
    ["about", "About"],
    x.amenities.length && ["highlights", "Highlights"],
    x.schedule.length && ["schedule", "Schedule"],
    x.lineup.length && ["lineup", "Line-up"],
    x.gallery.length && ["gallery", "Gallery"],
    ["venue", "Venue"],
    x.faqs.length && ["faqs", "FAQs"],
    (event.terms || event.refundPolicy) && ["policies", "Policies"],
  ].filter(Boolean) as [string, string][];

  const more = (await upcomingEvents()).filter((e) => e.id !== event.id).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.tagline ?? event.description.slice(0, 300),
    startDate: event.startDate.toISOString(),
    endDate: event.endDate?.toISOString(),
    eventStatus: isCancelled ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    image: event.bannerUrl ? [event.bannerUrl] : undefined,
    location: { "@type": "Place", name: event.venue, address: [event.address, event.city].filter(Boolean).join(", ") },
    organizer: { "@type": "Organization", name: organizer },
    offers: event.ticketTypes.map((t) => ({
      "@type": "Offer", name: t.name, price: t.price, priceCurrency: "INR", url: pageUrl,
      availability: t.quantity - t.sold > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    })),
  };

  return (
    <>
      {!isDraft && <script type="application/ld+json" nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}

      {/* BANNER */}
      <section className="relative">
        <div className="relative h-[26rem] overflow-hidden sm:h-[32rem]">
          <EventBanner url={event.bannerUrl} title={event.title} className="animate-ken-burns" lazy={false} sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/10" />
        </div>
        {isCancelled && (
          <div className="absolute inset-x-0 top-24 flex justify-center px-4">
            <div className="animate-pop max-w-xl rounded-2xl border border-red-400/40 bg-red-600/90 px-5 py-3 text-center text-snow shadow-2xl">
              <p className="font-display text-lg font-bold">This event has been cancelled</p>
              <p className="text-sm text-snow/90">{event.cancelReason ? `${event.cancelReason} · ` : ""}All tickets have been refunded to the original payment method.</p>
            </div>
          </div>
        )}
        {isDraft && (
          <div className="absolute inset-x-0 top-24 flex justify-center px-4">
            <span className="badge animate-pop border-amber-400/40 bg-amber-500/90 py-1.5 text-snow"><Eye className="size-3.5" /> Draft preview - only visible to you (owner)</span>
          </div>
        )}

        <div className="container-x relative -mt-52 grid gap-10 pb-16 lg:grid-cols-[1fr_400px]">
          <div className="min-w-0">
            <Link href="/events" className="animate-fade-up group inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white">
              <ArrowLeft className="size-4 transition group-hover:-translate-x-1" />All events
            </Link>
            <div className="animate-fade-up mt-4 flex flex-wrap gap-2 [animation-delay:100ms]">
              <span className="badge border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-200">{event.category}</span>
              {sold >= 10 && <span className="badge border-white/15 bg-white/10 text-slate-200"><Users className="size-3.5" />{sold.toLocaleString("en-IN")}+ going</span>}
              {!ended && left > 0 && left <= 50 && <span className="badge border-amber-400/40 bg-amber-500/15 text-amber-300">🔥 Selling fast - {left} left</span>}
              {!ended && left <= 0 && <span className="badge border-red-400/40 bg-red-500/15 text-red-300">Sold out</span>}
              {ended && <span className="badge border-white/15 bg-white/10 text-slate-300">Event ended</span>}
            </div>
            <h1 className="animate-fade-up mt-4 font-display text-4xl font-bold tracking-tight text-white [animation-delay:200ms] sm:text-6xl">{event.title}</h1>
            {event.tagline && <p className="animate-fade-up mt-3 text-lg text-slate-300 [animation-delay:300ms] sm:text-xl">{event.tagline}</p>}

            <div className="animate-fade-up mt-8 [animation-delay:400ms]">
              {!isCancelled && <Countdown start={event.startDate.toISOString()} end={event.endDate?.toISOString()} />}
            </div>

            {/* Key info */}
            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {info.map(({ icon: Icon, label, value }, i) => (
                <Reveal key={label} delay={i * 60}>
                  <div className="card card-hover group flex h-full items-center gap-4 p-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/5 ring-1 ring-white/10 transition group-hover:scale-110 group-hover:ring-fuchsia-400/40"><Icon className="size-5 text-fuchsia-300" /></span>
                    <div className="min-w-0"><p className="text-xs text-slate-500">{label}</p><p className="font-medium text-white">{value}</p></div>
                  </div>
                </Reveal>
              ))}
            </div>

            {/* Section nav */}
            <SectionNav items={nav} />

            <div className="mt-10 space-y-14">
              <Reveal as="section"><section id="about" className="scroll-mt-44">
                <SectionTitle icon={FileText}>About this event</SectionTitle>
                <div className="mt-5 whitespace-pre-line leading-relaxed text-slate-300">{event.description}</div>
              </section></Reveal>

              {x.amenities.length > 0 && (
                <section id="highlights" className="scroll-mt-44">
                  <Reveal><SectionTitle icon={Sparkles}>Highlights & amenities</SectionTitle></Reveal>
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {x.amenities.map((a, i) => (
                      <Reveal key={a} delay={i * 50} variant="scale">
                        <div className="card card-hover group flex items-center gap-3 p-3.5">
                          <AmenityIcon k={a} className="size-5 shrink-0 text-violet-300 transition group-hover:scale-125" />
                          <span className="text-sm font-medium text-slate-200">{amenityLabel(a)}</span>
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </section>
              )}

              {x.schedule.length > 0 && (
                <section id="schedule" className="scroll-mt-44">
                  <Reveal><SectionTitle icon={ListChecks}>Schedule</SectionTitle></Reveal>
                  <ol className="relative mt-6 space-y-4 border-l border-dashed border-white/15 pl-8">
                    {x.schedule.map((s, i) => (
                      <Reveal as="li" key={i} delay={i * 90} variant="left" className="relative">
                        <span className="absolute -left-[2.43rem] top-4 grid size-5 place-items-center rounded-full bg-ink-950 ring-2 ring-fuchsia-500">
                          <span className="size-2 rounded-full bg-fuchsia-500" />
                        </span>
                        <div className="card card-hover p-4 sm:flex sm:items-start sm:gap-5">
                          <span className="inline-block shrink-0 rounded-lg bg-fuchsia-500/10 px-2.5 py-1 font-display text-sm font-bold text-fuchsia-300 sm:w-24 sm:text-center">{s.time}</span>
                          <div className="mt-2 sm:mt-0">
                            <p className="font-semibold text-white">{s.title}</p>
                            {s.description && <p className="mt-1 text-sm text-slate-400">{s.description}</p>}
                          </div>
                        </div>
                      </Reveal>
                    ))}
                  </ol>
                </section>
              )}

              {x.lineup.length > 0 && (
                <section id="lineup" className="scroll-mt-44">
                  <Reveal><SectionTitle icon={Mic2}>Line-up & speakers</SectionTitle></Reveal>
                  <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {x.lineup.map((p, i) => (
                      <Reveal key={i} delay={i * 90} variant="scale">
                        <div className="card card-hover group overflow-hidden text-center">
                          <div className="aspect-square overflow-hidden bg-gradient-to-br from-violet-600/40 to-pink-500/40">
                            {p.imageUrl ? (
                              <div className="relative h-full w-full"><SmartImage src={p.imageUrl} alt={p.name} sizes="(min-width: 640px) 260px, 50vw" className="transition duration-700 group-hover:scale-110" /></div>
                            ) : (
                              <span className="grid h-full place-items-center font-display text-5xl font-bold text-snow/90 transition duration-500 group-hover:scale-110">{p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                            )}
                          </div>
                          <div className="p-4">
                            <p className="font-semibold text-white">{p.name}</p>
                            {p.role && <p className="text-sm text-slate-400">{p.role}</p>}
                          </div>
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </section>
              )}

              {x.gallery.length > 0 && (
                <section id="gallery" className="scroll-mt-44">
                  <Reveal><SectionTitle icon={Images}>Gallery</SectionTitle></Reveal>
                  <Reveal className="mt-6"><Gallery images={x.gallery.map((src) => ({ src, thumb: canOptimize(src) ? `/_next/image?url=${encodeURIComponent(src)}&w=640&q=70` : src, full: canOptimize(src) ? `/_next/image?url=${encodeURIComponent(src)}&w=1920&q=75` : src }))} /></Reveal>
                </section>
              )}

              <section id="venue" className="scroll-mt-44">
                <Reveal><SectionTitle icon={MapPin}>Venue & directions</SectionTitle></Reveal>
                <Reveal className="mt-6">
                  <div className="card overflow-hidden">
                    <iframe
                      title="Venue map"
                      className="h-72 w-full border-0 grayscale-[30%] sm:h-80"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      src={`https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                      <div>
                        <p className="font-semibold text-white">{event.venue}</p>
                        <p className="text-sm text-slate-400">{[event.address, event.city].filter(Boolean).join(", ")}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a className="btn btn-secondary" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`}><MapPin className="size-4" />Open in Maps</a>
                        <a className="btn btn-primary" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`}><Navigation className="size-4" />Directions</a>
                      </div>
                    </div>
                  </div>
                </Reveal>
              </section>

              {x.faqs.length > 0 && (
                <section id="faqs" className="scroll-mt-44">
                  <Reveal><SectionTitle icon={MessageCircleQuestion}>Frequently asked questions</SectionTitle></Reveal>
                  <div className="mt-6 space-y-3">
                    {x.faqs.map((f, i) => (
                      <Reveal key={i} delay={i * 60}>
                        <details className="card group p-5 transition hover:border-violet-400/30 [&_summary::-webkit-details-marker]:hidden">
                          <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold text-white">
                            {f.q}<ChevronDown className="size-5 shrink-0 text-slate-400 transition duration-300 group-open:rotate-180" />
                          </summary>
                          <p className="animate-fade-in mt-3 whitespace-pre-line leading-relaxed text-slate-400">{f.a}</p>
                        </details>
                      </Reveal>
                    ))}
                  </div>
                </section>
              )}

              {(event.terms || event.refundPolicy) && (
                <section id="policies" className="scroll-mt-44">
                  <Reveal><SectionTitle icon={ShieldAlert}>Terms & policies</SectionTitle></Reveal>
                  <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {event.refundPolicy && (
                      <Reveal variant="left"><div className="card h-full p-6">
                        <p className="font-semibold text-white">Refund & cancellation</p>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-400">{event.refundPolicy}</p>
                      </div></Reveal>
                    )}
                    {event.terms && (
                      <Reveal variant="right"><div className="card h-full p-6">
                        <p className="font-semibold text-white">Entry rules & terms</p>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-400">{event.terms}</p>
                      </div></Reveal>
                    )}
                  </div>
                </section>
              )}

              {/* Organizer */}
              <Reveal>
                <div className="card relative overflow-hidden p-6">
                  <div className="glow -right-10 -top-10 size-40 bg-fuchsia-600" />
                  <div className="relative flex flex-wrap items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                      <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 font-display text-2xl font-bold text-snow">{organizer[0]}</span>
                      <div><p className="text-xs uppercase tracking-wider text-slate-500">Organized by</p><p className="font-display text-xl font-bold text-white">{organizer}</p></div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {event.contactEmail && <a href={`mailto:${event.contactEmail}`} className="btn btn-secondary"><Mail className="size-4" />Email</a>}
                      {event.contactPhone && <a href={`tel:${event.contactPhone.replace(/[^\d+]/g, "")}`} className="btn btn-secondary"><Phone className="size-4" />Call</a>}
                      {event.contactPhone && <a href={`https://wa.me/${event.contactPhone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="btn btn-secondary">WhatsApp</a>}
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>

          {/* SIDEBAR */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:-m-2 lg:max-h-[calc(100vh-7rem)] lg:self-start panel-scroll lg:overflow-y-auto lg:overscroll-contain lg:p-2 [scrollbar-gutter:stable]">
            <div id="tickets" className="animate-fade-up card scroll-mt-28 bg-ink-900/85 p-6 shadow-2xl shadow-black/30 [animation-delay:300ms]">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-xl font-bold text-white">Get tickets</h2>
                {prices.length > 0 && <span className="text-sm text-slate-400">from <b className="text-white">{formatINR(minPrice)}</b></span>}
              </div>
              <p className="mb-5 mt-1 text-sm text-slate-400">Choose your tickets - you can mix ticket types</p>
              <BookingForm
                eventId={event.id}
                closed={closed}
                ticketTypes={event.ticketTypes.map((t) => {
                  const sale = t.salesStart && t.salesStart > now ? "NOT_STARTED" : t.salesEnd && t.salesEnd < now ? "ENDED" : "OPEN";
                  const when = (d: Date) => formatDate(d, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
                  const saleNote = sale === "NOT_STARTED" ? `On sale from ${when(t.salesStart!)}` : sale === "OPEN" && t.salesEnd ? `Sales end ${when(t.salesEnd)}` : null;
                  return { id: t.id, name: t.name, description: t.description, price: t.price, left: t.quantity - t.sold, sale, saleNote };
                })}
              />
            </div>
            {!closed && (() => {
              // ticket types that are on sale but have no seats left → offer the waitlist
              const soldOut = event.ticketTypes.filter((t) => t.quantity - t.sold <= 0 && !(t.salesEnd && t.salesEnd < now) && !(t.salesStart && t.salesStart > now));
              return soldOut.length > 0 && <WaitlistForm eventId={event.id} types={soldOut.map((t) => ({ id: t.id, name: t.name }))} />;
            })()}
            {!ended && (
              <div className="animate-fade-up card p-5 [animation-delay:450ms]">
                <p className="flex items-center gap-2 text-sm font-semibold text-white"><CalendarPlus className="size-4 text-fuchsia-300" />Add to calendar</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <a href={googleCalendarUrl(event, pageUrl)} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm py-2">Google</a>
                  <a href={`/e/${event.slug}/calendar.ics`} className="btn btn-secondary btn-sm py-2"><Download className="size-3.5" />Apple / Outlook</a>
                </div>
              </div>
            )}
            <div className="animate-fade-up card p-5 [animation-delay:600ms]">
              <p className="text-sm font-semibold text-white">Share with friends</p>
              <div className="mt-3"><ShareBar title={event.title} path={`/e/${event.slug}`} /></div>
            </div>
          </aside>
        </div>
      </section>

      {more.length > 0 && (
        <section className="container-x pb-24">
          <Reveal><h2 className="h2 text-2xl sm:text-3xl lg:text-3xl">More events you might like</h2></Reveal>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {more.map((e, i) => <Reveal key={e.slug} delay={i * 120} className="h-full"><EventCard event={e} /></Reveal>)}
          </div>
        </section>
      )}

      <MobileBookBar label={prices.length ? (minPrice === 0 ? "Free" : `From ${formatINR(minPrice)}`) : "-"} disabled={!!closed} />
    </>
  );
}
