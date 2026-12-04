import { LoadingLabel, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div className="container-x max-w-4xl pb-16 pt-32">
      <LoadingLabel text="Loading tickets" />
      <div className="flex flex-col items-center gap-3">
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="mt-12 space-y-6">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="card flex flex-col gap-6 p-7 md:flex-row">
            <div className="flex-1 space-y-3"><Skeleton className="h-3 w-40" /><Skeleton className="h-7 w-2/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-1/2" /></div>
            <Skeleton className="mx-auto size-44" />
          </div>
        ))}
      </div>
    </div>
  );
}
