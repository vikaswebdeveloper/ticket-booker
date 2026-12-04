import { HeroSkeleton, LoadingLabel, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div className="container-x pb-24 pt-36">
      <LoadingLabel />
      <HeroSkeleton />
      <div className="mt-16 space-y-6">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
      </div>
    </div>
  );
}
