import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
} from '../hooks/useNotifications';
import { getErrorMessage } from '../api/axios';
import { formatDateTime, timeAgo } from '../utils/formatters';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/Skeleton';

export function Notifications() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [page, setPage] = useState(1);

  const queryParams = {
    ...(filter === 'unread' ? { unread: 'true' } : {}),
    page,
    limit: 15,
  };

  const { data, isLoading, isError, error, refetch } =
    useNotificationsList(queryParams);

  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();

  const notifications = data?.data || [];
  const unreadCount = data?.unreadCount ?? 0;
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };

  const handleFilterChange = (nextFilter) => {
    setFilter(nextFilter);
    setPage(1);
  };

  const handleOpenNotification = async (item) => {
    if (!item.read) {
      try {
        await markReadMutation.mutateAsync(item._id);
      } catch {
        // Error toast handled by mutation
      }
    }
    if (item.link) {
      navigate(item.link);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Notifications"
        description={
          unreadCount > 0
            ? `You have ${unreadCount} unread ${unreadCount === 1 ? 'notification' : 'notifications'}.`
            : 'All caught up on your contract updates.'
        }
        action={
          unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => markAllMutation.mutate()}
              isLoading={markAllMutation.isPending}
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark all as read
            </Button>
          )
        }
      />

      <Card padding="sm">
        <div
          role="group"
          aria-label="Filter notifications"
          className="flex items-center gap-2"
        >
          {[
            { value: 'all', label: 'All' },
            { value: 'unread', label: `Unread (${unreadCount})` },
          ].map((tab) => {
            const isSelected = filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleFilterChange(tab.value)}
                aria-pressed={isSelected}
                className={[
                  'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600',
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : isError ? (
        <Card className="py-10 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Could not load notifications
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {getErrorMessage(error, 'Please try again.')}
          </p>
          <div className="mt-5">
            <Button onClick={() => refetch()}>Retry</Button>
          </div>
        </Card>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={
            filter === 'unread'
              ? 'No unread notifications'
              : 'No notifications yet'
          }
          description={
            filter === 'unread'
              ? 'You have read all of your notifications.'
              : 'Updates about contract invites, submissions, approvals, and payments will appear here.'
          }
          action={
            filter === 'unread' ? (
              <Button variant="secondary" onClick={() => handleFilterChange('all')}>
                View all notifications
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          <Card padding="none" className="overflow-hidden">
            <ul className="divide-y divide-slate-100">
              {notifications.map((item) => (
                <li
                  key={item._id}
                  className={[
                    'flex items-start justify-between gap-3 p-4 transition-colors',
                    !item.read ? 'bg-indigo-50/40' : 'bg-white',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenNotification(item)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-lg cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className={[
                        'mt-2 h-2 w-2 shrink-0 rounded-full',
                        !item.read ? 'bg-indigo-600' : 'bg-slate-200',
                      ].join(' ')}
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={[
                          'text-sm leading-snug',
                          !item.read
                            ? 'font-semibold text-slate-900'
                            : 'text-slate-600',
                        ].join(' ')}
                      >
                        {item.message}
                      </p>
                      <p
                        className="mt-1 text-xs text-slate-400"
                        title={formatDateTime(item.createdAt)}
                      >
                        {timeAgo(item.createdAt)}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(item._id)}
                    disabled={deleteMutation.isPending}
                    aria-label="Delete notification"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          {pagination.pages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                  disabled={pagination.page >= pagination.pages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Notifications;
