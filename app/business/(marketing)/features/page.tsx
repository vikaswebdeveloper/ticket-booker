import type { Metadata } from "next";
import {
  BarChart3, Bell, Download, Eye, Globe, Layers, Lock, MessageSquarePlus, Palette, QrCode, ScanLine, Smartphone, Ticket, Users, Wallet,
} from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { Reveal } from "@/components/motion/reveal";

export const metadata: Metadata = { title: "Features" };

const groups = [
  {
    id: "event-pages",
    title: "Event pages that sell",
    text: "A dedicated, branded page for every event that looks stunning on every screen.",
    items: [
      { icon: Globe, title: "Shareable event link", text: "A clean URL you can share on Instagram, WhatsApp, email or print on posters." },
      { icon: Palette, title: "Custom banner & details", text: "Your artwork, description, venue, date and organizer details - beautifully laid out." },
      { icon: Smartphone, title: "Mobile-first design", text: "Most guests book on their phones. Every page is built for thumbs first." },
    ],
  },
  {
    id: "ticketing",
    title: "Ticketing made simple",
    text: "Flexible ticket tiers with real-time inventory so you never oversell.",
    items: [
      { icon: Layers, title: "Unlimited tiers", text: "Early bird, General, VIP, Student, Group passes - each with its own price and capacity." },
      { icon: Ticket, title: "Instant QR tickets", text: "Guests get their QR tickets immediately after booking, printable or on-screen." },
      { icon: Lock, title: "Oversell protection", text: "Inventory is locked per booking so capacity is always respected." },
    ],
  },
  {
    id: "check-in",
    title: "Event-day check-in",
    text: "Turn any smartphone into a high-speed ticket scanner.",
    items: [
      { icon: ScanLine, title: "Camera QR scanner", text: "Point, scan, done. Valid tickets turn green; duplicates and fakes are flagged in red." },
      { icon: QrCode, title: "Single-use codes", text: "Every ticket can be used exactly once - screenshots can't sneak in twice." },
      { icon: Bell, title: "Manual lookup", text: "Phone dead? Enter the ticket code manually and check the guest in." },
    ],
  },
  {
    id: "insights",
    title: "Insights & control",
    text: "Know exactly how your event is performing at every moment.",
    items: [
      { icon: BarChart3, title: "Live dashboard", text: "Tickets sold, revenue, attendance rate - updated in real time." },
      { icon: Users, title: "Attendee list", text: "Every guest's name, email, phone, ticket type and check-in time in one place." },
      { icon: Download, title: "CSV export", text: "Download your full guest list anytime for your records or CRM." },
    ],
  },
  {
    id: "client-portal",
    title: "A portal for your clients",
    text: "Organisers you work with get their own read-only login to follow sales as they happen.",
    items: [
      { icon: Eye, title: "Live results", text: "Tickets sold, check-ins and sales charts for their own events, nothing else." },
      { icon: Wallet, title: "Clear payouts", text: "Every rupee explained: what customers paid, fees, refunds and the payout date." },
      { icon: MessageSquarePlus, title: "Change requests", text: "Need a new time or ticket type? Clients ask from the portal and you see it right away." },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        eyebrow="Features"
        title={<>Built for organizers who <span className="gradient-text">hate queues</span></>}
        subtitle="Everything from a beautiful event page to fraud-proof QR entry - handled for you, end to end."
      />
      <div className="container-x space-y-24 pb-24">
        {groups.map((g, gi) => (
          <section key={g.title} id={g.id} className="grid scroll-mt-28 grid-cols-1 gap-10 lg:grid-cols-[1fr_2fr]">
            <Reveal variant="left" className="lg:sticky lg:top-28 lg:self-start">
              <span className="font-display text-sm font-semibold text-fuchsia-300">0{gi + 1}</span>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">{g.title}</h2>
              <p className="mt-3 text-slate-400">{g.text}</p>
            </Reveal>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map(({ icon: Icon, title, text }, i) => (
                <Reveal key={title} delay={i * 120} className="h-full"><div className="card card-hover group h-full p-6">
                  <Icon className="size-7 text-violet-300 transition duration-500 group-hover:-rotate-12 group-hover:scale-125" />
                  <h3 className="mt-4 font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
                </div></Reveal>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
