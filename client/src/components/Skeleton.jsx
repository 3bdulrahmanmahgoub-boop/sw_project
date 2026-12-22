export function SkeletonLine({ className = 'h-4 w-full' }) {
  return (
    <div
      className={`animate-pulse rounded bg-[#E5E0D8]/80 dark:bg-slate-700/70 ${className}`}
    />
  );
}

export function SkeletonTable({ rows = 6, cols = 6 }) {
  return (
    <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
      <div className="bg-[#FAF9F6] dark:bg-[#121C29] border-b border-[#E5E0D8] dark:border-[#253447] px-4 py-3 grid gap-4"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonLine key={i} className="h-3 w-20" />
        ))}
      </div>
      <div className="divide-y divide-[#E5E0D8]/60 dark:divide-[#253447]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="px-4 py-3.5 grid gap-4 items-center"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, cIdx) => (
              <SkeletonLine
                key={cIdx}
                className={cIdx === 0 ? 'h-4 w-24' : 'h-3.5 w-3/4'}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonCardGrid({ count = 8 }) {
  return (
    <div className="grid grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-5 space-y-4 shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-2 flex-1">
              <SkeletonLine className="h-5 w-28" />
              <SkeletonLine className="h-3 w-40" />
            </div>
            <SkeletonLine className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonLine className="h-6 w-24" />
          <SkeletonLine className="h-3 w-full" />
          <div className="pt-2 border-t border-[#E5E0D8] dark:border-[#253447] flex justify-between">
            <SkeletonLine className="h-7 w-24" />
            <SkeletonLine className="h-7 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonDashboard() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-5 shadow-sm space-y-3"
          >
            <SkeletonLine className="h-3 w-28" />
            <SkeletonLine className="h-7 w-24" />
            <SkeletonLine className="h-3 w-36" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-6 h-80 flex flex-col justify-between">
          <SkeletonLine className="h-4 w-48" />
          <SkeletonLine className="h-56 w-full" />
        </div>
        <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-6 h-80 space-y-4">
          <SkeletonLine className="h-4 w-40" />
          <SkeletonLine className="h-6 w-full" />
          <SkeletonLine className="h-6 w-full" />
          <SkeletonLine className="h-6 w-full" />
          <SkeletonLine className="h-6 w-full" />
        </div>
      </div>
      <SkeletonTable rows={4} cols={4} />
    </div>
  );
}
