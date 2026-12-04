import { LoadingLabel, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div>
      <LoadingLabel />
      <div className="mb-8 flex items-end justify-between">
        <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-64" /></div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card space-y-4 p-5"><div className="flex justify-between"><Skeleton className="h-4 w-20" /><Skeleton className="size-9" /></div><Skeleton className="h-8 w-24" /></div>
        ))}
      </div>
      <div className="card mt-6 p-6"><Skeleton className="h-4 w-40" /><Skeleton className="mt-3 h-7 w-24" /><Skeleton className="mt-6 h-56" /></div>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="card flex items-center gap-6 p-6"><Skeleton className="size-40 shrink-0 rounded-full" /><div className="flex-1 space-y-3"><Skeleton className="h-4" /><Skeleton className="h-4" /><Skeleton className="h-4 w-2/3" /></div></div>
        ))}
      </div>
    </div>
  );
}
