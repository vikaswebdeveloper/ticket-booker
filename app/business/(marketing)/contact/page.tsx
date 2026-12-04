import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { site } from "@/lib/site";
import { ContactForm } from "./contact-form";
import { Reveal } from "@/components/motion/reveal";

export const metadata: Metadata = { title: "Contact" };

const info = [
  { icon: Mail, label: "Email us", value: site.email },
  { icon: Phone, label: "Call / WhatsApp", value: site.phone },
  { icon: MapPin, label: "Office", value: site.address },
  { icon: Clock, label: "Hours", value: "Mon-Sat, 10am - 7pm IST" },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={<>Let&apos;s launch your <span className="gradient-text">next event</span></>}
        subtitle="Share a few details and we'll set up your event page, ticket tiers and QR check-in for you."
      />
      <section className="container-x grid gap-10 pb-24 lg:grid-cols-[1fr_1.5fr]">
        <div className="space-y-4">
          {info.map(({ icon: Icon, label, value }, i) => (
            <Reveal key={label} delay={i * 100} variant="left"><div className="card card-hover group flex items-center gap-4 p-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500/20 to-pink-500/20 ring-1 ring-white/10">
                <Icon className="size-5 text-fuchsia-300 transition group-hover:scale-125" />
              </span>
              <div><p className="text-sm text-slate-400">{label}</p><p className="font-semibold text-white">{value}</p></div>
            </div></Reveal>
          ))}
          <Reveal delay={400} variant="left"><div className="card p-6">
            <h3 className="font-semibold text-white">What to include</h3>
            <ul className="mt-3 list-inside list-disc space-y-1.5 text-sm text-slate-400">
              <li>Event name & short description</li>
              <li>Date, start & end time</li>
              <li>Venue & city</li>
              <li>Ticket types, prices & capacity</li>
              <li>Banner / poster image</li>
              <li>Schedule, line-up, FAQs & rules (optional)</li>
            </ul>
          </div></Reveal>
        </div>
        <Reveal variant="right"><ContactForm /></Reveal>
      </section>
    </>
  );
}
