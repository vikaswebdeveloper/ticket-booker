import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowRight, BarChart3, CalendarCheck, CheckCircle2, ClipboardList, Globe, Mail, Mic2, Music, PartyPopper, Presentation,
  QrCode, ScanLine, ShieldCheck, Smartphone, Sparkles, Star, Trophy, Palette, Laugh, GraduationCap, Zap,
} from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { CountUp } from "@/components/motion/count-up";

export const metadata: Metadata = { title: { absolute: "Tixora for Business - ticketing & QR check-in for organizers" } };

const features = [
  { icon: Globe, title: "Beautiful event pages", text: "Every event gets its own modern, mobile-first page with banner, schedule, venue and tickets." },
  { icon: QrCode, title: "Unique QR tickets", text: "Each guest receives a tamper-proof QR ticket the moment they book - ready to show at the gate." },
  { icon: ScanLine, title: "1-second check-in", text: "Scan tickets with any phone camera. Duplicates and invalid tickets are flagged instantly." },
  { icon: ClipboardList, title: "Multiple ticket tiers", text: "Early bird, VIP, student, group - set prices and capacity for each tier with live sell-through." },
  { icon: BarChart3, title: "Live sales dashboard", text: "Track bookings, revenue and attendance in real time, and export the guest list anytime." },
  { icon: ShieldCheck, title: "Fraud-proof entry", text: "One ticket, one entry. Every code is single-use and verified against our database." },
];

const steps = [
  { icon: Mail, title: "Share your event details", text: "Send us the name, date, venue, ticket tiers and banner. That's all we need." },
  { icon: Sparkles, title: "We launch your page", text: "We set up a polished event page with its own link that you can share anywhere." },
  { icon: Smartphone, title: "Guests book & get QR", text: "Attendees book in a few taps and instantly receive their QR tickets." },
  { icon: CalendarCheck, title: "Scan at the door", text: "On event day we scan guests in - no paper lists, no queues, no gatecrashers." },
];

const testimonials = [
  { name: "Ananya R.", role: "Founder, IndieBeats Fest", quote: "We checked in 2,000 people in under 40 minutes. The QR scanner is ridiculously fast." },
  { name: "Karan M.", role: "Community Lead, DevMeet", quote: "I just sent the details on WhatsApp and the page was live the same evening. Zero hassle." },
  { name: "Priya S.", role: "Events, Bloom Workshops", quote: "Our guests love how clean the event page looks. Feels like a premium brand." },
];

const marquee = [
  { icon: Music, label: "Concerts" }, { icon: Presentation, label: "Conferences" }, { icon: GraduationCap, label: "College fests" },
  { icon: Palette, label: "Workshops" }, { icon: Laugh, label: "Comedy nights" }, { icon: Trophy, label: "Sports & marathons" },
  { icon: Mic2, label: "Meetups & talks" }, { icon: PartyPopper, label: "Parties" },
];

const stats = [
  { to: 250, suffix: "K+", label: "Tickets issued" },
  { to: 1200, suffix: "+", label: "Events hosted" },
  { to: 0.4, decimals: 1, suffix: "s", label: "Avg. check-in time" },
  { to: 99.9, decimals: 1, suffix: "%", label: "Uptime on event day" },
];

export default async function BusinessHome() {
  const qrSvg = await QRCode.toString("TKT-DEMO-2026", { type: "svg", margin: 0, color: { dark: "#0d0b17", light: "#ffffff" } });

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="bg-grid absolute inset-0" />
        <div className="glow -top-32 left-1/4 h-96 w-96 bg-violet-600" />
        <div className="glow right-0 top-20 h-80 w-80 bg-pink-600" />
        <div className="container-x relative grid items-center gap-16 pb-16 pt-28 sm:pt-36 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              <span className="animate-fade-up block [animation-delay:100ms]">Sell tickets.</span>
              <span className="animate-fade-up gradient-text block [animation-delay:250ms]">Scan guests in.</span>
              <span className="animate-fade-up block [animation-delay:400ms]">Done.</span>
            </h1>
            <p className="animate-fade-up mt-6 max-w-xl text-lg leading-relaxed text-slate-400 [animation-delay:550ms]">
              Give us your event details and we&apos;ll launch a stunning ticketing page, deliver QR tickets to every
              attendee, and handle lightning-fast check-in on event day.
            </p>
            <div className="animate-fade-up mt-9 flex flex-wrap gap-3 [animation-delay:700ms]">
              <Link href="/business/contact" className="btn btn-primary group px-7 py-3 text-base">Launch your event <ArrowRight className="size-4 group-hover:animate-bounce-x" /></Link>
              <Link href="/business/pricing" className="btn btn-secondary px-7 py-3 text-base">See pricing</Link>
            </div>
            <div className="animate-fade-up mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-400 [animation-delay:850ms]">
              {["Only 2% per ticket", "Live in hours", "Works on any phone"].map((t) => (
                <span key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-emerald-400" />{t}</span>
              ))}
            </div>
          </div>

          {/* Ticket mockup */}
          <div className="animate-fade-up relative mx-auto w-full max-w-sm [animation-delay:400ms]">
            <div className="animate-float relative">
              <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-violet-500/40 to-pink-500/40 blur-2xl" />
              <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-ink-800/90 shadow-2xl backdrop-blur-xl">
                <div className="bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-500 p-6">
                  <p className="text-xs font-semibold uppercase tracking-widest text-snow/80">Music Festival</p>
                  <p className="mt-1 font-display text-2xl font-bold text-snow">Neon Nights 2026</p>
                  <p className="mt-3 text-sm text-snow/85">Sat, 14 Mar · 7:00 PM</p>
                  <p className="text-sm text-snow/85">Palace Grounds, Bengaluru</p>
                </div>
                <div className="relative flex items-center">
                  <span className="absolute -left-3 size-6 rounded-full bg-ink-950" />
                  <div className="mx-5 w-full border-t-2 border-dashed border-white/15" />
                  <span className="absolute -right-3 size-6 rounded-full bg-ink-950" />
                </div>
                <div className="flex items-center gap-5 p-6">
                  <div className="relative overflow-hidden rounded-xl bg-snow p-2.5">
                    <div className="size-24 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
                    <div className="animate-scan absolute inset-x-1 top-2 h-0.5 bg-fuchsia-500 shadow-[0_0_12px_2px] shadow-fuchsia-500" />
                  </div>
                  <div className="space-y-2 text-sm">
                    <div><p className="text-xs text-slate-500">Guest</p><p className="font-semibold text-white">Aarav Sharma</p></div>
                    <div><p className="text-xs text-slate-500">Ticket</p><p className="font-semibold text-white">VIP · 1 Admit</p></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="animate-pop card absolute -bottom-6 -left-6 flex items-center gap-3 bg-ink-900/90 px-4 py-3 shadow-xl [animation-delay:1200ms] sm:-left-12">
              <span className="animate-pulse-ring grid size-9 place-items-center rounded-full bg-emerald-500/20"><CheckCircle2 className="size-5 text-emerald-400" /></span>
              <div><p className="text-sm font-semibold text-white">Checked in</p><p className="text-xs text-slate-400">0.4s · Gate 2</p></div>
            </div>
            <div className="animate-pop card absolute -right-3 -top-5 flex items-center gap-2 bg-ink-900/90 px-3 py-2 shadow-xl [animation-delay:1500ms] sm:-right-8">
              <Zap className="size-4 text-amber-400" /><p className="text-xs font-semibold text-white">+128 sold today</p>
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <section className="marquee-wrap relative overflow-hidden border-y border-white/10 bg-white/[0.02] py-6 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="animate-marquee flex w-max gap-12">
          {[...marquee, ...marquee].map(({ icon: Icon, label }, i) => (
            <span key={i} className="flex items-center gap-3 whitespace-nowrap font-display text-lg font-semibold text-slate-400">
              <Icon className="size-5 text-fuchsia-300" /> {label}
            </span>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="container-x grid grid-cols-2 gap-8 py-16 md:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 100} className="text-center">
            <p className="font-display text-4xl font-bold text-white sm:text-5xl"><CountUp to={s.to} decimals={s.decimals} suffix={s.suffix} /></p>
            <p className="mt-1 text-sm text-slate-400">{s.label}</p>
          </Reveal>
        ))}
      </section>

      {/* FEATURES */}
      <section className="section container-x pt-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Everything included</p>
          <h2 className="h2 mt-3">All you need to run a <span className="gradient-text">sold-out event</span></h2>
          <p className="mt-4 text-lg text-slate-400">From the first ticket sold to the last guest through the door.</p>
        </Reveal>
        <div className="mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={(i % 3) * 120} className="h-full">
              <div className="card card-hover group h-full p-7">
                <span className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-violet-500/20 to-pink-500/20 ring-1 ring-white/10 transition duration-500 group-hover:scale-110 group-hover:from-violet-500/40 group-hover:to-pink-500/40">
                  <Icon className="size-6 text-fuchsia-300 group-hover:animate-wiggle" />
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="section relative scroll-mt-20 overflow-hidden border-y border-white/10 bg-ink-900/40">
        <div className="glow left-1/2 top-1/2 h-72 w-[36rem] -translate-x-1/2 -translate-y-1/2 bg-violet-700 opacity-25" />
        <div className="container-x relative">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="h2 mt-3">From details to doors open in 4 steps</h2>
          </Reveal>
          <div className="relative mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 150} className="relative h-full">
                {i < steps.length - 1 && (
                  <span aria-hidden className="absolute -right-[1.15rem] top-1/2 z-10 hidden size-8 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-ink-900 text-fuchsia-300 shadow-lg lg:grid">
                    <ArrowRight className="size-4 animate-[bounce-x_1.6s_ease-in-out_infinite]" />
                  </span>
                )}
                <div className="card card-hover group h-full p-7">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-xl bg-ink-900 ring-1 ring-white/10 transition duration-500 group-hover:rotate-6 group-hover:ring-fuchsia-400/50">
                      <Icon className="size-6 text-violet-300" />
                    </span>
                    <span className="font-display text-5xl font-bold text-white/5 transition duration-500 group-hover:text-white/15">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="section container-x">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Loved by organizers</p>
          <h2 className="h2 mt-3">Organizers sleep better on event night</h2>
        </Reveal>
        <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 150} variant="scale" className="h-full">
              <figure className="card card-hover h-full p-7">
                <div className="flex gap-1">{Array.from({ length: 5 }).map((_, j) => <Star key={j} className="size-4 fill-amber-400 text-amber-400" />)}</div>
                <blockquote className="mt-4 leading-relaxed text-slate-300">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 font-semibold text-snow">{t.name[0]}</span>
                  <div><p className="text-sm font-semibold text-white">{t.name}</p><p className="text-xs text-slate-400">{t.role}</p></div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

    </>
  );
}
