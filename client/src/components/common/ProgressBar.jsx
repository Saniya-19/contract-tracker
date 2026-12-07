const TONE_CLASSES = {
  indigo: 'bg-indigo-600',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  rose: 'bg-rose-600',
  slate: 'bg-slate-600',
};

export function ProgressBar({
  value = 0,
  tone = 'indigo',
  label,
  showPercentage = false,
  size = 'md',
  className = '',
}) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const heightClass = size === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div className={['w-full', className].join(' ')}>
      {(label || showPercentage) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          {label && <span className="font-medium text-slate-600">{label}</span>}
          {showPercentage && (
            <span className="font-semibold text-slate-700">{Math.round(clamped)}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        className={[
          'w-full overflow-hidden rounded-full bg-slate-100',
          heightClass,
        ].join(' ')}
      >
        <div
          className={[
            'h-full rounded-full transition-all duration-300',
            TONE_CLASSES[tone] || TONE_CLASSES.indigo,
          ].join(' ')}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;
