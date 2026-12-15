export function CardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-2xl border border-slate-200/80 bg-white/70 p-6 dark:border-slate-800 dark:bg-slate-900/60 ${className}`}>
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800/60" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/60" />
        <div className="h-3 w-4/5 rounded bg-slate-100 dark:bg-slate-800/60" />
      </div>
    </div>
  );
}

export function ReviewSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-1.5">
            <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-36 rounded bg-slate-100 dark:bg-slate-800/60" />
          </div>
        </div>
        <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/60" />
        <div className="h-3.5 w-5/6 rounded bg-slate-100 dark:bg-slate-800/60" />
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex animate-pulse items-center justify-between rounded-xl border border-slate-200/70 bg-white/60 p-4 dark:border-slate-800 dark:bg-slate-900/40"
        >
          <div className="space-y-2">
            <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800/60" />
          </div>
          <div className="h-6 w-16 rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  );
}
