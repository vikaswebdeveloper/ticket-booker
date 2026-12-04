import { LoadingLabel, Skeleton, SkeletonText } from "@/components/skeleton";

export default function Loading() {
  return (
    <>
      <LoadingLabel text="Loading event" />
      <Skeleton className="h-[26rem] rounded-none sm:h-[32rem]" />
      <div className="container-x -mt-52 grid gap-10 pb-24 lg:grid-cols-[1fr_400px]">
        <div className="relative">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="mt-5 h-12 w-4/5" />
          <Skeleton className="mt-3 h-5 w-3/5" />
          <div className="mt-8 flex gap-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-16" />)}</div>
          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card flex items-center gap-4 p-4"><Skeleton className="size-11 shrink-0" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/3" /><Skeleton className="h-4 w-3/4" /></div></div>
            ))}
          </div>
          <Skeleton className="mt-12 h-7 w-56" />
          <SkeletonText lines={5} className="mt-5" />
        </div>
        <div className="card relative space-y-4 p-6">
          <Skeleton className="h-6 w-32" />
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
          <Skeleton className="h-11" />
          <Skeleton className="h-12 rounded-xl" />
        </div>
      </div>
    </>
  );
}
