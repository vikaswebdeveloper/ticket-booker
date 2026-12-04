export function PageHero({ eyebrow, title, subtitle }: { eyebrow: string; title: React.ReactNode; subtitle?: string }) {
  return (
    <section className="relative overflow-hidden pb-12 pt-36 sm:pt-44">
      <div className="bg-grid absolute inset-0" />
      <div className="glow -top-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 bg-violet-600" />
      <div className="glow right-10 top-20 size-64 bg-pink-600" />
      <div className="container-x relative text-center">
        <p className="eyebrow animate-fade-up">{eyebrow}</p>
        <h1 className="animate-fade-up mx-auto mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-white [animation-delay:120ms] sm:text-6xl">{title}</h1>
        {subtitle && <p className="animate-fade-up mx-auto mt-5 max-w-2xl text-lg text-slate-400 [animation-delay:240ms]">{subtitle}</p>}
      </div>
    </section>
  );
}
