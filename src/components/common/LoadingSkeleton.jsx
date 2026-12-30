export function LoadingSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-14 w-full animate-pulse rounded-lg border border-zinc-200 bg-zinc-100/70 dark:border-[#27272A] dark:bg-[#18181B]/80"
        />
      ))}
    </div>
  );
}
