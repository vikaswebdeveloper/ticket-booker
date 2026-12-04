import { site } from "@/lib/site";
import { Reveal } from "@/components/motion/reveal";

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: { h: string; body: React.ReactNode }[] }) {
  return (
    <div className="container-x max-w-3xl pb-24 pt-36">
      <p className="eyebrow animate-fade-up">Legal</p>
      <h1 className="animate-fade-up mt-3 font-display text-4xl font-bold tracking-tight text-white [animation-delay:100ms] sm:text-5xl">{title}</h1>
      <p className="animate-fade-up mt-3 text-sm text-slate-500 [animation-delay:150ms]">Last updated: {site.legal.lastUpdated}</p>
      <p className="animate-fade-up mt-6 leading-relaxed text-slate-300 [animation-delay:200ms]">{intro}</p>

      <nav className="card animate-fade-up mt-8 p-5 [animation-delay:250ms]">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">On this page</p>
        <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {sections.map((s, i) => (
            <li key={s.h}><a href={`#s${i + 1}`} className="text-slate-400 transition hover:text-fuchsia-300">{i + 1}. {s.h}</a></li>
          ))}
        </ol>
      </nav>

      <div className="mt-10 space-y-10">
        {sections.map((s, i) => (
          <Reveal key={s.h}>
            <section id={`s${i + 1}`} className="scroll-mt-28">
              <h2 className="font-display text-xl font-bold text-white">{i + 1}. {s.h}</h2>
              <div className="mt-3 space-y-3 leading-relaxed text-slate-400 [&_a]:text-fuchsia-300 [&_b]:text-slate-200 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">{s.body}</div>
            </section>
          </Reveal>
        ))}
      </div>

      <div className="card mt-14 p-6 text-sm text-slate-400">
        <p className="font-semibold text-white">Contact & grievances</p>
        <p className="mt-2">{site.legal.entityName}<br />{site.legal.registeredAddress}{site.legal.gstin && <><br />GSTIN: {site.legal.gstin}</>}</p>
        <p className="mt-2">Support: <a className="text-fuchsia-300" href={`mailto:${site.legal.supportEmail}`}>{site.legal.supportEmail}</a> · {site.phone}<br />
          Grievance Officer: {site.legal.grievanceOfficer} - <a className="text-fuchsia-300" href={`mailto:${site.legal.grievanceEmail}`}>{site.legal.grievanceEmail}</a> (we acknowledge within 48 hours and resolve within 30 days)</p>
      </div>
    </div>
  );
}
