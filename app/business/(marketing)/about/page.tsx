import type { Metadata } from "next";
import { HeartHandshake, Rocket, ShieldCheck, Sparkles } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { CountUp } from "@/components/motion/count-up";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "About" };

const values = [
  { icon: Sparkles, title: "Design matters", text: "Your event page is your first impression. We obsess over making it beautiful." },
  { icon: Rocket, title: "Speed on event day", text: "Every second at the gate counts. Our check-in is built to be instant." },
  { icon: ShieldCheck, title: "Trust & security", text: "Single-use codes and secure data handling keep your event and guests safe." },
  { icon: HeartHandshake, title: "Done-for-you service", text: "You focus on the event. We handle the tech, setup and support." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title={<>We make events <span className="gradient-text">feel effortless</span></>}
        subtitle={`${site.name} was born at a festival gate - watching hundreds of people wait in line while staff searched paper lists. We knew there was a better way.`}
      />
      <section className="container-x grid items-center gap-12 pb-24 lg:grid-cols-2">
        <Reveal variant="left" className="space-y-5 text-lg leading-relaxed text-slate-400">
          <h2 className="font-display text-3xl font-bold text-white">Our story</h2>
          <p>
            Organizers shouldn&apos;t need to be tech experts to sell tickets. Yet most platforms bury them in
            dashboards, settings and fees. So we built something different: a done-for-you ticketing service.
          </p>
          <p>
            You send us your event details. We craft a stunning event page, manage ticket sales, deliver QR tickets
            to every guest, and make sure check-in on the day is smooth and lightning fast.
          </p>
          <p>
            Today we power concerts, conferences, college fests, workshops and meetups across India - and we&apos;re
            just getting started.
          </p>
        </Reveal>
        <div className="grid grid-cols-2 gap-4">
          {([[2021, "", "Founded"], [1200, "+", "Events powered"], [250, "K+", "Guests checked in"], [40, "+", "Cities"]] as const).map(([n, suf, l], i) => (
            <Reveal key={l} delay={i * 120} variant="scale" className={i % 2 ? "translate-y-8" : ""}>
              <div className="card card-hover p-8">
                <p className="font-display text-4xl font-bold gradient-text">{l === "Founded" ? n : <CountUp to={n} suffix={suf} />}</p>
                <p className="mt-2 text-sm text-slate-400">{l}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="section border-t border-white/10 bg-ink-900/40">
        <div className="container-x">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">What we believe</p>
            <h2 className="h2 mt-3">Our values</h2>
          </Reveal>
          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 120} className="h-full"><div className="card card-hover group h-full p-7">
                <Icon className="size-8 text-fuchsia-300 group-hover:animate-wiggle" />
                <h3 className="mt-5 font-display text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
              </div></Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
