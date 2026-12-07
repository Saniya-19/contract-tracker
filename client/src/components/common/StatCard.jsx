import { Link } from 'react-router-dom';
import Card from '../ui/Card';

const TONE_CLASSES = {
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
  slate: 'bg-slate-100 text-slate-600',
  blue: 'bg-blue-50 text-blue-600',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'indigo',
  to,
}) {
  const content = (
    <Card className="h-full transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={[
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
              TONE_CLASSES[tone] || TONE_CLASSES.indigo,
            ].join(' ')}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
    </Card>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
      >
        {content}
      </Link>
    );
  }

  return content;
}

export default StatCard;
