import { EventCardSkeleton, LoadingLabel, Skeleton } from "@/components/skeleton";

/** Customer home: featured slider + rows of events per type. */
export default function Loading() {
  return (
    <div className="container-x pb-24 pt-24 sm:pt-28">
      <LoadingLabel />
      <Skeleton className="aspect-[4/5] w-full rounded-3xl sm:aspect-[16/9] lg:aspect-[21/8]" />
      {Array.from({ length: 2 }).map((_, s) => (
        <div key={s} className="mt-14">
          <div className="flex items-end justify-between">
            <div className="space-y-2"><Skeleton className="h-3 w-20" /><Skeleton className="h-8 w-40" /></div>
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className={i ? "hidden sm:block" : ""}><EventCardSkeleton /></div>)}
          </div>
        </div>
      ))}
    </div>
  );
}
