import { LoadingLabel, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div>
      <LoadingLabel />
      <div className="mb-8 space-y-2"><Skeleton className="h-8 w-56" /><Skeleton className="h-4 w-80 max-w-full" /></div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="card flex items-center gap-4 p-5">
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div>
            <Skeleton className="h-8 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
