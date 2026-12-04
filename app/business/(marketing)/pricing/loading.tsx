import { HeroSkeleton, LoadingLabel, Skeleton } from "@/components/skeleton";

/** Pricing: one price card with the calculator. */
export default function Loading() {
  return (
    <div className="container-x pb-24 pt-36">
      <LoadingLabel />
      <HeroSkeleton />
      <div className="card mx-auto mt-14 grid max-w-5xl grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_1.05fr]">
        <div className="space-y-4">
          <Skeleton className="h-3 w-28" /><Skeleton className="h-14 w-48" /><Skeleton className="h-4 w-full max-w-sm" />
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-4 w-3/4" />)}
          <Skeleton className="h-12 w-48 rounded-xl" />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
