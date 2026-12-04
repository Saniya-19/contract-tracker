import { Loader2 } from 'lucide-react';

const SPINNER_SIZES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-10 w-10',
};

export function Spinner({ size = 'md', fullPage = false, label = 'Loading...', className = '' }) {
  const spinner = (
    <div
      role="status"
      aria-live="polite"
      className={['inline-flex flex-col items-center justify-center gap-2', className].join(' ')}
    >
      <Loader2
        className={['animate-spin text-indigo-600', SPINNER_SIZES[size] || SPINNER_SIZES.md].join(' ')}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </div>
  );

  if (fullPage) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4">
        <div className="flex flex-col items-center gap-3">
          {spinner}
          <p className="text-sm font-medium text-slate-500">{label}</p>
        </div>
      </div>
    );
  }

  return spinner;
}

export default Spinner;
