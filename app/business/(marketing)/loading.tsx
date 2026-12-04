import { LoadingLabel, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div className="container-x pb-24 pt-28 sm:pt-36">
      <LoadingLabel />
      <div className="grid items-center gap-16 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-4">
          <Skeleton className="h-14 w-4/5" />
          <Skeleton className="h-14 w-3/5" />
          <Skeleton className="h-14 w-2/5" />
          <Skeleton className="mt-4 h-4 w-full max-w-xl" />
          <Skeleton className="h-4 w-3/4 max-w-lg" />
          <div className="flex gap-3 pt-5"><Skeleton className="h-12 w-44 rounded-xl" /><Skeleton className="h-12 w-36 rounded-xl" /></div>
        </div>
        <Skeleton className="mx-auto h-80 w-full max-w-sm rounded-3xl" />
      </div>
    </div>
  );
}
