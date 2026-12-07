import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  IndianRupee,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useDashboardStats } from '../hooks/useDashboard';
import { getErrorMessage } from '../api/axios';
import { CONTRACT_STATUSES, ROLE_LABELS } from '../utils/constants';
import { formatCurrency, timeAgo } from '../utils/formatters';
import PageHeader from '../components/ui/PageHeader';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton, SkeletonCard } from '../components/ui/Skeleton';
import StatCard from '../components/common/StatCard';
import DeadlineBadge from '../components/common/DeadlineBadge';
import ActivityFeed from '../components/common/ActivityFeed';
import StatusBadge from '../components/common/StatusBadge';

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-36 rounded-lg" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonCard key={i} lines={2} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={4} />
      </div>
    </div>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const { data: stats, isLoading, isError, error, refetch } = useDashboardStats();

  const isFreelancer = user?.role === 'freelancer';
  const roleLabel = ROLE_LABELS[user?.role] || user?.role;

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${user?.name || 'there'}`}
          description="Overview of your contracts, milestones, and payments."
        />
        <Card className="text-center py-10">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Could not load dashboard stats
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {getErrorMessage(error, 'Please try again.')}
          </p>
          <div className="mt-5">
            <Button onClick={() => refetch()}>Retry</Button>
          </div>
        </Card>
      </div>
    );
  }

  const contractCounts = stats?.contractCounts || {};
  const totalContracts = Object.values(contractCounts).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0
  );
  const upcomingDeadlines = stats?.upcomingDeadlines || [];
  const recentActivity = stats?.recentActivity || [];
  const pendingApprovals = stats?.pendingApprovals || [];

  const statusOrder = isFreelancer
    ? ['draft', 'pending', 'active', 'completed', 'rejected', 'cancelled']
    : ['pending', 'active', 'completed', 'rejected', 'cancelled'];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name || 'there'}`}
        description={
          isFreelancer
            ? 'Track your active contracts, deliverables, and earnings.'
            : 'Review pending contracts, approve milestones, and track payments.'
        }
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant={isFreelancer ? 'primary' : 'info'}>{roleLabel}</Badge>
            {isFreelancer && (
              <Link to="/contracts/new">
                <Button size="sm">
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  New contract
                </Button>
              </Link>
            )}
          </div>
        }
      />

      {totalContracts === 0 ? (
        <EmptyState
          icon={FileText}
          title={isFreelancer ? 'No contracts yet' : 'No contracts assigned yet'}
          description={
            isFreelancer
              ? 'Create your first contract, break it into milestones, and send it to your client.'
              : 'When a freelancer sends you a contract, it will appear here for your review.'
          }
          action={
            isFreelancer ? (
              <Link to="/contracts/new">
                <Button>
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Create your first contract
                </Button>
              </Link>
            ) : (
              <Link to="/contracts">
                <Button variant="secondary">View contracts</Button>
              </Link>
            )
          }
        />
      ) : (
        <>
          {/* Stat Cards */}
          {isFreelancer ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <StatCard
                title="Earned"
                value={formatCurrency(stats?.earned || 0)}
                subtitle="Paid milestones"
                icon={IndianRupee}
                tone="emerald"
              />
              <StatCard
                title="Awaiting Payment"
                value={formatCurrency(stats?.awaitingPayment || 0)}
                subtitle="Approved milestones"
                icon={Wallet}
                tone="indigo"
              />
              <StatCard
                title="In-Progress Value"
                value={formatCurrency(stats?.inProgressValue || 0)}
                subtitle="Active & submitted work"
                icon={Clock}
                tone="blue"
              />
              <StatCard
                title="Active Contracts"
                value={contractCounts.active || 0}
                subtitle={`Total value ${formatCurrency(stats?.totalContractValue || 0)}`}
                icon={Briefcase}
                tone="indigo"
                to="/contracts?status=active"
              />
              <StatCard
                title="Overdue Milestones"
                value={stats?.overdueCount || 0}
                subtitle="Across active contracts"
                icon={AlertTriangle}
                tone={(stats?.overdueCount || 0) > 0 ? 'rose' : 'slate'}
                to="/contracts?status=active"
              />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Total Payable"
                value={formatCurrency(stats?.totalPayable || 0)}
                subtitle="Unpaid milestones in active contracts"
                icon={Wallet}
                tone="amber"
              />
              <StatCard
                title="Paid"
                value={formatCurrency(stats?.paid || 0)}
                subtitle="Completed milestone payments"
                icon={CheckCircle2}
                tone="emerald"
              />
              <StatCard
                title="Pending Approvals"
                value={pendingApprovals.length}
                subtitle="Submitted milestones awaiting review"
                icon={Clock}
                tone={pendingApprovals.length > 0 ? 'indigo' : 'slate'}
              />
              <StatCard
                title="Overdue Milestones"
                value={stats?.overdueCount || 0}
                subtitle="Across active contracts"
                icon={AlertTriangle}
                tone={(stats?.overdueCount || 0) > 0 ? 'rose' : 'slate'}
                to="/contracts?status=active"
              />
            </div>
          )}

          {/* Client "Needs your approval" Section */}
          {!isFreelancer && (
            <Card>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Needs your approval
                  </h2>
                  <p className="text-xs text-slate-500">
                    Submitted deliverables waiting for your review
                  </p>
                </div>
                {pendingApprovals.length > 0 && (
                  <Badge variant="warning">{pendingApprovals.length} waiting</Badge>
                )}
              </div>

              {pendingApprovals.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No milestones are waiting for your approval right now.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {pendingApprovals.map((item) => (
                    <li key={item._id}>
                      <Link
                        to={`/contracts/${item.contract}`}
                        className="flex flex-col gap-2 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between rounded-lg px-2 -mx-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            Contract: {item.contractTitle}
                            {item.submittedAt ? ` · Submitted ${timeAgo(item.submittedAt)}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-semibold text-slate-900">
                            {formatCurrency(item.amount)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
                            Review
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {/* Middle Grid: Upcoming Deadlines & Contract Counts by Status */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Upcoming deadlines
                  </h2>
                  <p className="text-xs text-slate-500">
                    Next pending or in-progress milestones in active contracts
                  </p>
                </div>
                <Link
                  to="/contracts?status=active"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View active
                </Link>
              </div>

              {upcomingDeadlines.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No upcoming milestone deadlines in active contracts.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {upcomingDeadlines.map((item) => (
                    <li key={item._id}>
                      <Link
                        to={`/contracts/${item.contract}`}
                        className="flex flex-col gap-2 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between rounded-lg px-2 -mx-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-medium text-slate-900">
                              #{item.order} {item.title}
                            </p>
                            <StatusBadge status={item.status} type="milestone" />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {item.contractTitle} · {formatCurrency(item.amount)}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <DeadlineBadge dueDate={item.dueDate} status={item.status} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Contracts by status
                  </h2>
                  <p className="text-xs text-slate-500">
                    {totalContracts} total {totalContracts === 1 ? 'contract' : 'contracts'}
                  </p>
                </div>
                <Link
                  to="/contracts"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View all
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {statusOrder.map((statusKey) => {
                  const cfg = CONTRACT_STATUSES[statusKey];
                  const count = contractCounts[statusKey] || 0;
                  return (
                    <Link
                      key={statusKey}
                      to={`/contracts?status=${statusKey}`}
                      className="rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-indigo-200 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      <StatusBadge status={statusKey} type="contract" />
                      <p className="mt-2.5 text-2xl font-bold text-slate-900">{count}</p>
                      <p className="text-xs text-slate-500">{cfg?.label}</p>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <div className="mb-4">
              <h2 className="text-base font-semibold text-slate-900">Recent activity</h2>
              <p className="text-xs text-slate-500">
                Latest updates across your contracts
              </p>
            </div>
            <ActivityFeed
              items={recentActivity}
              emptyMessage="No contract activity yet."
            />
          </Card>
        </>
      )}
    </div>
  );
}

export default Dashboard;
