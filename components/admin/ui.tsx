import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const published = status === "PUBLISHED";
  const cancelled = status === "CANCELLED";
  return (
    <span className={cn("badge", cancelled ? "border-red-500/30 bg-red-500/10 text-red-300" : published ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-amber-500/30 bg-amber-500/10 text-amber-300")}>
      <span className={cn("size-1.5 rounded-full", cancelled ? "bg-red-400" : published ? "bg-emerald-400" : "bg-amber-400")} />
      {cancelled ? "Cancelled" : published ? "Published" : "Draft"}
    </span>
  );
}

export function StatCard({ label, value, icon: Icon, hint }: { label: string; value: React.ReactNode; icon: React.ElementType; hint?: string }) {
  return (
    <div className="card card-hover group p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <span className="grid size-9 place-items-center rounded-lg bg-white/5 ring-1 ring-white/10"><Icon className="size-4 text-fuchsia-300 transition group-hover:scale-125" /></span>
      </div>
      <p className="mt-3 font-display text-3xl font-bold text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="card p-12 text-center text-slate-400">{children}</div>;
}

export function Progress({ value, max }: { value: number; max: number }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500 transition-[width] duration-1000" style={{ width: `${pct}%` }} />
    </div>
  );
}
