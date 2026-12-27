export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col">
          <div className="aspect-3/4 w-full animate-pulse rounded-lg bg-secondary/70" />
          <div className="mt-3 space-y-2">
            <div className="h-3 w-16 animate-pulse rounded bg-secondary/70" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-secondary/70" />
            <div className="h-4 w-24 animate-pulse rounded bg-secondary/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
