export const SkeletonCard = () => (
  <div className="card animate-pulse p-5">
    <div className="flex items-center justify-between">
      <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
    </div>
    <div className="mt-4 h-7 w-24 rounded bg-slate-200 dark:bg-slate-800" />
    <div className="mt-2 h-3 w-36 rounded bg-slate-100 dark:bg-slate-800/70" />
  </div>
);

export const SkeletonTable = ({ rows = 5, cols = 6 }) => (
  <div className="card overflow-hidden">
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="grid animate-pulse gap-4 p-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, cIdx) => (
            <div key={cIdx} className="h-4 rounded bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ))}
    </div>
  </div>
);
