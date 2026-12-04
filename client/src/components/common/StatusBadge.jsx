import { CONTRACT_STATUSES, MILESTONE_STATUSES } from '../../utils/constants';

export function StatusBadge({ status, type, className = '' }) {
  const statusMap =
    type === 'milestone'
      ? MILESTONE_STATUSES
      : type === 'contract'
        ? CONTRACT_STATUSES
        : { ...CONTRACT_STATUSES, ...MILESTONE_STATUSES };

  const config = statusMap[status] || {
    label: status || 'Unknown',
    colorClass: 'bg-slate-100 text-slate-700 ring-slate-200',
    dotClass: 'bg-slate-400',
  };

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        config.colorClass,
        className,
      ].join(' ')}
    >
      <span className={['h-1.5 w-1.5 rounded-full', config.dotClass].join(' ')} aria-hidden="true" />
      {config.label}
    </span>
  );
}

export default StatusBadge;
