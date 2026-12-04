import { EventCardSkeleton, HeroSkeleton, LoadingLabel, Skeleton } from "@/components/skeleton";

/** Events: page hero + filter sidebar (desktop) / Filters button (phone) + event grid. */
export default function Loading() {
  return (
    <div className="container-x pb-24 pt-36">
      <LoadingLabel />
      <HeroSkeleton />
      <div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="card hidden space-y-5 p-5 lg:block">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-11 rounded-xl" />
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="space-y-2"><Skeleton className="h-3.5 w-20" /><Skeleton className="h-11 rounded-xl" /></div>)}
        </div>
        <div>
          <div className="mb-6 flex items-center justify-between"><Skeleton className="h-10 w-28 rounded-xl lg:hidden" /><Skeleton className="h-4 w-24" /></div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <EventCardSkeleton key={i} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
