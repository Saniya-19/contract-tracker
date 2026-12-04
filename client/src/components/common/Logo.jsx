import { FileCheck2 } from 'lucide-react';

export function Logo({ className = '', showText = true }) {
  return (
    <span className={['inline-flex items-center gap-2.5', className].join(' ')}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
        <FileCheck2 className="h-5 w-5" aria-hidden="true" />
      </span>
      {showText && (
        <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          Contract<span className="text-indigo-600">Tracker</span>
        </span>
      )}
    </span>
  );
}

export default Logo;
