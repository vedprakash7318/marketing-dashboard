export function SkeletonBox({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800/80 ${className}`}
    />
  );
}

export function KPISkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <SkeletonBox className="h-4 w-28" />
            <SkeletonBox className="h-9 w-9 rounded-xl" />
          </div>
          <SkeletonBox className="mt-4 h-8 w-36" />
          <div className="mt-4 flex items-center justify-between">
            <SkeletonBox className="h-5 w-20 rounded-full" />
            <SkeletonBox className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ height = 'h-72' }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between mb-5">
        <div>
          <SkeletonBox className="h-5 w-44" />
          <SkeletonBox className="mt-2 h-3.5 w-64" />
        </div>
        <SkeletonBox className="h-8 w-40 rounded-lg" />
      </div>
      <SkeletonBox className={`w-full rounded-xl ${height}`} />
    </div>
  );
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <SkeletonBox className="h-5 w-48" />
        <SkeletonBox className="h-9 w-64 rounded-lg" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <SkeletonBox key={idx} className="h-12 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <KPISkeletonGrid count={8} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
      <TableSkeleton rows={5} />
    </div>
  );
}
