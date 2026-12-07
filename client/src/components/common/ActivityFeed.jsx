import {
  ArrowUpDown,
  Banknote,
  CheckCircle2,
  Edit3,
  FilePlus2,
  ListPlus,
  Play,
  RotateCcw,
  Send,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { ACTIVITY_ACTION_STYLES } from '../../utils/constants';
import { formatDateTime, timeAgo } from '../../utils/formatters';
import Button from '../ui/Button';

const CATEGORY_ICONS = {
  contract_create: FilePlus2,
  edit: Edit3,
  send: Send,
  approve: CheckCircle2,
  reject: XCircle,
  cancel: XCircle,
  complete: CheckCircle2,
  milestone_add: ListPlus,
  delete: Trash2,
  reorder: ArrowUpDown,
  start: Play,
  submit: Upload,
  revision: RotateCcw,
  paid: Banknote,
  upload: Upload,
};

const TONE_CLASSES = {
  slate: 'bg-slate-100 text-slate-600',
  amber: 'bg-amber-50 text-amber-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  rose: 'bg-rose-50 text-rose-600',
  zinc: 'bg-zinc-100 text-zinc-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  blue: 'bg-blue-50 text-blue-600',
  teal: 'bg-teal-50 text-teal-600',
  orange: 'bg-orange-50 text-orange-600',
};

export function ActivityFeed({
  items = [],
  hasMore = false,
  onLoadMore,
  isLoadingMore = false,
  emptyMessage = 'No activity recorded yet.',
}) {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">{emptyMessage}</p>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-slate-100">
        {items.map((item) => {
          const style = ACTIVITY_ACTION_STYLES[item.action] || {
            tone: 'slate',
            category: 'edit',
          };
          const Icon = CATEGORY_ICONS[style.category] || Edit3;
          const toneClass = TONE_CLASSES[style.tone] || TONE_CLASSES.slate;
          const actorName = item.actor?.name || 'System';

          return (
            <li key={item._id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span
                className={[
                  'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                  toneClass,
                ].join(' ')}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-800">{item.message}</p>
                {item.meta?.reason && (
                  <p className="mt-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
                    Reason: {item.meta.reason}
                  </p>
                )}
                {item.meta?.notes && (
                  <p className="mt-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs text-orange-700">
                    Notes: {item.meta.notes}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span className="font-medium text-slate-600">{actorName}</span>
                  <span aria-hidden="true">·</span>
                  <time
                    dateTime={item.createdAt}
                    title={formatDateTime(item.createdAt)}
                    className="cursor-default"
                  >
                    {timeAgo(item.createdAt)}
                  </time>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {hasMore && onLoadMore && (
        <div className="pt-2 text-center">
          <Button
            variant="secondary"
            size="sm"
            onClick={onLoadMore}
            isLoading={isLoadingMore}
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}

export default ActivityFeed;
