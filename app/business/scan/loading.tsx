import { LoadingLabel, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-24">
      <LoadingLabel text="Loading scanner" />
      <Skeleton className="h-8 w-64" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <Skeleton className="aspect-video" />
        <div className="space-y-4"><Skeleton className="h-36" /><Skeleton className="h-48" /></div>
      </div>
    </div>
  );
}
