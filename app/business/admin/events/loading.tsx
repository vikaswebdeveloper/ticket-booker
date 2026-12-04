import { LoadingLabel, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div>
      <LoadingLabel />
      <div className="mb-8 flex items-end justify-between"><div className="space-y-2"><Skeleton className="h-8 w-40" /><Skeleton className="h-4 w-24" /></div><Skeleton className="h-10 w-32" /></div>
      <div className="card divide-y divide-white/5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-6 px-5 py-4">
            <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/4" /></div>
            <Skeleton className="hidden h-4 w-28 md:block" /><Skeleton className="h-6 w-20 rounded-full" /><Skeleton className="hidden h-2 w-32 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
