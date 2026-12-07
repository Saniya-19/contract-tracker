export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={['animate-pulse rounded-lg bg-slate-200/80', className].join(' ')}
    />
  );
}

export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={[
        'rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-3',
        className,
      ].join(' ')}
    >
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          className={idx === lines - 1 ? 'h-4 w-2/3' : 'h-4 w-full'}
        />
      ))}
    </div>
  );
}

export default Skeleton;
