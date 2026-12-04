import { cn } from "@/lib/utils";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton", className)} />;
}

export function SkeletonText({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2.5", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <Skeleton className="aspect-[16/9] rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3.5 w-full" />
        <div className="flex justify-between pt-3"><Skeleton className="h-3.5 w-1/3" /><Skeleton className="h-3.5 w-1/5" /></div>
      </div>
    </div>
  );
}

/** Screen-reader announcement for loading pages */
export function LoadingLabel({ text = "Loading" }: { text?: string }) {
  return <span className="sr-only" role="status">{text}…</span>;
}

/* ---- page-shaped skeletons (used by loading.tsx files) ---- */

export function HeroSkeleton() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-4">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-11 w-full max-w-xl" />
      <Skeleton className="h-4 w-full max-w-lg" />
    </div>
  );
}

/** Legal pages: title + index + numbered text sections */
export function DocumentSkeleton() {
  return (
    <div className="container-x max-w-3xl pb-24 pt-36">
      <LoadingLabel />
      <Skeleton className="h-3 w-16" />
      <Skeleton className="mt-4 h-11 w-3/4" />
      <Skeleton className="mt-3 h-3 w-40" />
      <SkeletonText lines={3} className="mt-6" />
      <Skeleton className="mt-8 h-32" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="mt-10"><Skeleton className="h-6 w-1/2" /><SkeletonText lines={3} className="mt-4" /></div>
      ))}
    </div>
  );
}

/** Pages with a form card (contact, manage booking) */
export function FormPageSkeleton({ fields = 4, aside = true }: { fields?: number; aside?: boolean }) {
  return (
    <div className="container-x pb-24 pt-36">
      <LoadingLabel />
      <HeroSkeleton />
      <div className={`mx-auto mt-14 grid max-w-5xl gap-8 ${aside ? "lg:grid-cols-[1.3fr_1fr]" : ""}`}>
        <div className="card space-y-5 p-6 sm:p-8">
          {Array.from({ length: fields }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-3.5 w-28" /><Skeleton className="h-11" /></div>)}
          <Skeleton className="h-12 rounded-xl" />
        </div>
        {aside && <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>}
      </div>
    </div>
  );
}

/** Admin/portal list pages with a filter row and a table */
export function TableSkeleton({ rows = 8, picker = true }: { rows?: number; picker?: boolean }) {
  return (
    <div>
      <LoadingLabel />
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div className="space-y-2"><Skeleton className="h-8 w-44" /><Skeleton className="h-4 w-72 max-w-full" /></div><Skeleton className="h-10 w-36" /></div>
      {picker && <div className="mb-5 flex flex-wrap gap-3"><Skeleton className="h-11 w-72 max-w-full" /><Skeleton className="h-11 min-w-60 flex-1" /></div>}
      <div className="mb-5 flex flex-wrap gap-1.5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-7 w-24 rounded-full" />)}</div>
      <div className="card divide-y divide-white/5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-5 px-5 py-4">
            <div className="flex-1 space-y-2"><Skeleton className="h-4 w-40 max-w-full" /><Skeleton className="h-3 w-56 max-w-full" /></div>
            <Skeleton className="hidden h-4 w-24 sm:block" /><Skeleton className="hidden h-4 w-32 md:block" /><Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Event template form: numbered section cards */
export function EventFormSkeleton() {
  return (
    <div className="space-y-6">
      <LoadingLabel />
      <div className="space-y-2"><Skeleton className="h-8 w-40" /><Skeleton className="h-4 w-96 max-w-full" /></div>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="card grid gap-6 p-6 lg:grid-cols-[240px_1fr] lg:p-8">
          <div className="space-y-3"><Skeleton className="size-8" /><Skeleton className="h-5 w-32" /><Skeleton className="h-3.5 w-48" /></div>
          <div className="space-y-4">{Array.from({ length: 3 }).map((_, j) => <div key={j} className="space-y-2"><Skeleton className="h-3.5 w-24" /><Skeleton className="h-11" /></div>)}</div>
        </div>
      ))}
    </div>
  );
}

/** Scanner: event picker + camera box + side panels */
export function ScannerSkeleton() {
  return (
    <div>
      <LoadingLabel text="Loading scanner" />
      <div className="mb-6 space-y-2"><Skeleton className="h-8 w-56" /><Skeleton className="h-4 w-80 max-w-full" /></div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-11" /><Skeleton className="aspect-square sm:aspect-video" /></div>
        <div className="space-y-4"><Skeleton className="h-36" /><Skeleton className="h-48" /></div>
      </div>
    </div>
  );
}
