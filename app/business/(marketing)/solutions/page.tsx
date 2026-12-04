import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { upcomingEvents } from "@/lib/public-cache";
import { PageHero } from "@/components/site/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { SOLUTIONS } from "@/components/site/business-menu";

export const metadata: Metadata = { title: "Solutions" };
export const dynamic = "force-dynamic";

/** One short section per event type, each with a live example event of that type when there is one. */
export default async function SolutionsPage() {
  const upcoming = (await upcomingEvents()).filter((e) => (SOLUTIONS as readonly { category: string }[]).some((x) => x.category === e.category));
  const example = (category: string) => upcoming.find((e) => e.category === category);

  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title={<>Built for every kind of <span className="gradient-text">event</span></>}
        subtitle="Concerts, conferences, workshops, comedy nights or a city run - the same simple setup, tuned for how your event sells."
      />
      <div className="container-x space-y-6 pb-24">
        {SOLUTIONS.map(({ id, title, icon: Icon, pitch, points, category }, i) => {
          const ex = example(category);
          return (
            <Reveal key={id} variant={i % 2 ? "right" : "left"}>
              <section id={id} className="card grid scroll-mt-28 grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:p-10">
                <div>
                  <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-pink-500/25 ring-1 ring-white/10"><Icon className="size-6 text-fuchsia-300" /></span>
                  <h2 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">{title}</h2>
                  <p className="mt-3 leading-relaxed text-slate-400">{pitch}</p>
                  {ex && (
                    <Link href={`/e/${ex.slug}`} className="group mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-fuchsia-300 hover:text-fuchsia-200">
                      See a live example: {ex.title}<ArrowRight className="size-4 transition group-hover:translate-x-1" />
                    </Link>
                  )}
                </div>
                <ul className="space-y-3 self-center">
                  {points.map((p) => (
                    <li key={p} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm text-slate-300">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />{p}
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          );
        })}
      </div>
    </>
  );
}
