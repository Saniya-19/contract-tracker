import { AlertTriangle, Calendar } from 'lucide-react';
import { formatDate, getDaysRemaining } from '../../utils/formatters';

export function DeadlineBadge({ dueDate, status, showDate = true, className = '' }) {
  if (!dueDate) return null;

  const isFinished = status === 'approved' || status === 'paid';
  const days = getDaysRemaining(dueDate);
  const isOverdue = !isFinished && days !== null && days < 0;
  const isDueSoon = !isFinished && days !== null && days >= 0 && days <= 3;

  let badgeStyle = 'bg-slate-100 text-slate-700';
  let relativeLabel = '';

  if (!isFinished && days !== null) {
    if (isOverdue) {
      badgeStyle = 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200';
      relativeLabel = `${Math.abs(days)}d overdue`;
    } else if (days === 0) {
      badgeStyle = 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200';
      relativeLabel = 'Due today';
    } else if (isDueSoon) {
      badgeStyle = 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200';
      relativeLabel = `${days}d left`;
    } else {
      relativeLabel = `${days}d left`;
    }
  }

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        badgeStyle,
        className,
      ].join(' ')}
    >
      {isOverdue ? (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {showDate && <span>{formatDate(dueDate)}</span>}
      {relativeLabel && (
        <span className={showDate ? 'opacity-85' : ''}>
          {showDate ? `(${relativeLabel})` : relativeLabel}
        </span>
      )}
    </span>
  );
}

export default DeadlineBadge;
