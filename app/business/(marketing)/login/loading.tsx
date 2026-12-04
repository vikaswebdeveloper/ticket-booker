import { LoadingLabel, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div className="px-4 pb-24 pt-32 sm:pt-36">
      <LoadingLabel />
      <div className="card mx-auto w-full max-w-md space-y-4 p-8">
        <Skeleton className="h-7 w-32" /><Skeleton className="h-4 w-full" />
        <Skeleton className="h-11" /><Skeleton className="h-11" /><Skeleton className="h-12 rounded-xl" />
      </div>
    </div>
  );
}
