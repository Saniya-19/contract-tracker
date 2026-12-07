import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit3,
  FileQuestion,
  Send,
  User,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  useAcceptContract,
  useCancelContract,
  useContract,
  useRejectContract,
  useSendContract,
} from '../hooks/useContracts';
import { useContractActivity } from '../hooks/useActivity';
import { getErrorMessage } from '../api/axios';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  toPaise,
} from '../utils/formatters';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/Skeleton';
import StatusBadge from '../components/common/StatusBadge';
import ProgressBar from '../components/common/ProgressBar';
import ConfirmModal from '../components/common/ConfirmModal';
import ActivityFeed from '../components/common/ActivityFeed';
import MilestoneCard from '../components/milestones/MilestoneCard';

const TABS = [
  { id: 'milestones', label: 'Milestones' },
  { id: 'activity', label: 'Activity' },
  { id: 'details', label: 'Details' },
];

export function ContractDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const isFreelancer = user?.role === 'freelancer';
  const isClient = user?.role === 'client';

  const [activeTab, setActiveTab] = useState('milestones');
  const [activityMilestone, setActivityMilestone] = useState('');

  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);

  const {
    data: contractRes,
    isLoading,
    isError,
    error,
    refetch,
  } = useContract(id);

  const contract = contractRes?.data;
  const milestones = contract?.milestones || [];
  const progress = contract?.progress || {
    total: 0,
    approved: 0,
    paid: 0,
    percentComplete: 0,
  };

  const activityQuery = useContractActivity(
    activeTab === 'activity' ? id : null,
    { milestone: activityMilestone, limit: 15 }
  );

  const sendMutation = useSendContract(id);
  const cancelMutation = useCancelContract(id);
  const acceptMutation = useAcceptContract(id);
  const rejectMutation = useRejectContract(id);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={3} />
        <SkeletonCard lines={3} />
      </div>
    );
  }

  if (isError) {
    const status = error?.response?.status;
    if (status === 404) {
      return (
        <Card className="mx-auto max-w-md py-12 text-center" padding="lg">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <FileQuestion className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Contract not found</h1>
          <p className="mt-2 text-sm text-slate-600">
            This contract does not exist or you do not have permission to view it.
          </p>
          <div className="mt-6">
            <Link to="/contracts">
              <Button>Back to contracts</Button>
            </Link>
          </div>
        </Card>
      );
    }

    return (
      <Card className="mx-auto max-w-md py-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-semibold text-slate-900">
          Could not load contract
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {getErrorMessage(error, 'Please try again.')}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Button onClick={() => refetch()}>Retry</Button>
          <Link to="/contracts">
            <Button variant="secondary">Back to list</Button>
          </Link>
        </div>
      </Card>
    );
  }

  if (!contract) return null;

  const totalPaise = toPaise(contract.totalAmount);
  const milestonesPaise = milestones.reduce((sum, m) => sum + toPaise(m.amount), 0);
  const canSendDraft = milestones.length > 0 && milestonesPaise === totalPaise;

  const activityItems =
    activityQuery.data?.pages?.flatMap((page) => page?.data || []) || [];

  const handleTabKeyDown = (event, index) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = TABS[(index + 1) % TABS.length];
      setActiveTab(next.id);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = TABS[(index - 1 + TABS.length) % TABS.length];
      setActiveTab(prev.id);
    }
  };

  const handleConfirmSend = async () => {
    try {
      await sendMutation.mutateAsync();
      setSendModalOpen(false);
    } catch {
      // Toast handled by mutation
    }
  };

  const handleConfirmCancel = async () => {
    try {
      await cancelMutation.mutateAsync();
      setCancelModalOpen(false);
    } catch {
      // Toast handled by mutation
    }
  };

  const handleConfirmAccept = async () => {
    try {
      await acceptMutation.mutateAsync();
      setAcceptModalOpen(false);
    } catch {
      // Toast handled by mutation
    }
  };

  const handleConfirmReject = async (rejectionReason) => {
    try {
      await rejectMutation.mutateAsync(
        rejectionReason ? { rejectionReason } : {}
      );
      setRejectModalOpen(false);
    } catch {
      // Toast handled by mutation
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/contracts"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to contracts
        </Link>
      </div>

      {/* Header Card */}
      <Card className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {contract.title}
              </h1>
              <StatusBadge status={contract.status} type="contract" />
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>
                  Freelancer:{' '}
                  <strong className="font-medium text-slate-900">
                    {contract.freelancer?.name || 'Freelancer'}
                  </strong>
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>
                  Client:{' '}
                  <strong className="font-medium text-slate-900">
                    {contract.client?.name || contract.clientEmail}
                  </strong>
                </span>
              </span>

              {(contract.startDate || contract.endDate) && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <span>
                    {formatDate(contract.startDate)} – {formatDate(contract.endDate)}
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 lg:items-end shrink-0">
            <p className="text-2xl font-extrabold tracking-tight text-slate-900">
              {formatCurrency(contract.totalAmount, contract.currency || 'INR')}
            </p>

            {/* Contract-level Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {isFreelancer && contract.status === 'draft' && (
                <>
                  <Link to={`/contracts/${contract._id}/edit`}>
                    <Button variant="secondary" size="sm">
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    disabled={!canSendDraft || sendMutation.isPending}
                    onClick={() => setSendModalOpen(true)}
                    title={
                      canSendDraft
                        ? 'Send contract to client'
                        : 'Edit draft to match milestone sum to total amount'
                    }
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Send
                  </Button>
                </>
              )}

              {isFreelancer &&
                (contract.status === 'pending' || contract.status === 'active') && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setCancelModalOpen(true)}
                    disabled={cancelMutation.isPending}
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Cancel contract
                  </Button>
                )}

              {isClient && contract.status === 'pending' && (
                <>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setRejectModalOpen(true)}
                    disabled={rejectMutation.isPending || acceptMutation.isPending}
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setAcceptModalOpen(true)}
                    disabled={acceptMutation.isPending || rejectMutation.isPending}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Accept
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Rejection Reason Banner */}
        {contract.status === 'rejected' && contract.rejectionReason && (
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <span className="font-semibold">Rejection reason: </span>
              {contract.rejectionReason}
            </div>
          </div>
        )}

        {/* Progress Bar */}
        <ProgressBar
          value={progress.percentComplete}
          tone={progress.percentComplete === 100 ? 'emerald' : 'indigo'}
          label={`Overall milestone progress (${progress.approved + progress.paid}/${progress.total} approved or paid)`}
          showPercentage
        />

        {/* Key Timestamps */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>Created: {formatDate(contract.createdAt)}</span>
          {contract.sentAt && <span>Sent: {formatDateTime(contract.sentAt)}</span>}
          {contract.acceptedAt && (
            <span>Accepted: {formatDateTime(contract.acceptedAt)}</span>
          )}
          {contract.rejectedAt && (
            <span>Rejected: {formatDateTime(contract.rejectedAt)}</span>
          )}
          {contract.cancelledAt && (
            <span>Cancelled: {formatDateTime(contract.cancelledAt)}</span>
          )}
          {contract.completedAt && (
            <span className="font-medium text-emerald-700">
              Completed: {formatDateTime(contract.completedAt)}
            </span>
          )}
        </div>
      </Card>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Contract sections"
        className="flex gap-1 border-b border-slate-200"
      >
        {TABS.map((tab, index) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`tabpanel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={[
                'border-b-2 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-t-lg',
                isSelected
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900',
              ].join(' ')}
            >
              {tab.label}
              {tab.id === 'milestones' && ` (${milestones.length})`}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {activeTab === 'milestones' && (
        <div
          id="tabpanel-milestones"
          role="tabpanel"
          aria-labelledby="tab-milestones"
          className="space-y-4"
        >
          {milestones.length === 0 ? (
            <EmptyState
              title="No milestones added"
              description={
                isFreelancer && contract.status === 'draft'
                  ? 'Add milestones in the contract builder before sending this contract.'
                  : 'This contract does not have any milestones yet.'
              }
              action={
                isFreelancer && contract.status === 'draft' ? (
                  <Link to={`/contracts/${contract._id}/edit`}>
                    <Button>Edit milestones</Button>
                  </Link>
                ) : null
              }
            />
          ) : (
            <div className="relative space-y-4 sm:pl-6">
              {/* Vertical timeline accent on sm+ screens */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute left-2 top-6 bottom-6 w-0.5 bg-slate-200"
              />
              {milestones.map((milestone) => (
                <div key={milestone._id} className="relative">
                  <span
                    aria-hidden="true"
                    className="hidden sm:block absolute -left-5 top-7 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-600 ring-1 ring-indigo-200"
                  />
                  <MilestoneCard
                    contractId={contract._id}
                    contractStatus={contract.status}
                    currency={contract.currency || 'INR'}
                    milestone={milestone}
                    allMilestones={milestones}
                    userRole={user?.role}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div
          id="tabpanel-activity"
          role="tabpanel"
          aria-labelledby="tab-activity"
        >
          <Card className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Activity log
                </h2>
                <p className="text-xs text-slate-500">
                  Immutable audit trail for this contract
                </p>
              </div>
              {milestones.length > 0 && (
                <div className="w-full sm:w-64">
                  <Select
                    aria-label="Filter activity by milestone"
                    value={activityMilestone}
                    onChange={(e) => setActivityMilestone(e.target.value)}
                    options={[
                      { value: '', label: 'All milestones & contract' },
                      ...milestones.map((m) => ({
                        value: m._id,
                        label: `#${m.order} ${m.title}`,
                      })),
                    ]}
                  />
                </div>
              )}
            </div>

            {activityQuery.isLoading ? (
              <SkeletonCard lines={4} className="border-0 p-0 shadow-none" />
            ) : activityQuery.isError ? (
              <div className="py-8 text-center">
                <p className="text-sm text-rose-600">
                  {getErrorMessage(activityQuery.error, 'Could not load activity')}
                </p>
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => activityQuery.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              </div>
            ) : (
              <ActivityFeed
                items={activityItems}
                hasMore={Boolean(activityQuery.hasNextPage)}
                onLoadMore={() => activityQuery.fetchNextPage()}
                isLoadingMore={activityQuery.isFetchingNextPage}
              />
            )}
          </Card>
        </div>
      )}

      {activeTab === 'details' && (
        <div
          id="tabpanel-details"
          role="tabpanel"
          aria-labelledby="tab-details"
        >
          <Card className="space-y-6">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Description
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {contract.description || 'No description provided.'}
              </p>
            </div>

            <dl className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Freelancer</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {contract.freelancer?.name || '—'}
                </dd>
                <dd className="text-xs text-slate-500">{contract.freelancer?.email}</dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-500">Client</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {contract.client?.name || 'Unregistered / Pending link'}
                </dd>
                <dd className="text-xs text-slate-500">{contract.clientEmail}</dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-500">Amount &amp; Currency</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatCurrency(contract.totalAmount, contract.currency || 'INR')} (
                  {contract.currency || 'INR'})
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-500">Start date</dt>
                <dd className="mt-1 text-slate-900">{formatDate(contract.startDate)}</dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-500">End date</dt>
                <dd className="mt-1 text-slate-900">{formatDate(contract.endDate)}</dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-500">Created at</dt>
                <dd className="mt-1 text-slate-900">{formatDateTime(contract.createdAt)}</dd>
              </div>

              {contract.sentAt && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Sent at</dt>
                  <dd className="mt-1 text-slate-900">{formatDateTime(contract.sentAt)}</dd>
                </div>
              )}

              {contract.acceptedAt && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Accepted at</dt>
                  <dd className="mt-1 text-slate-900">
                    {formatDateTime(contract.acceptedAt)}
                  </dd>
                </div>
              )}

              {contract.rejectedAt && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Rejected at</dt>
                  <dd className="mt-1 text-slate-900">
                    {formatDateTime(contract.rejectedAt)}
                  </dd>
                </div>
              )}

              {contract.cancelledAt && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Cancelled at</dt>
                  <dd className="mt-1 text-slate-900">
                    {formatDateTime(contract.cancelledAt)}
                  </dd>
                </div>
              )}

              {contract.completedAt && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Completed at</dt>
                  <dd className="mt-1 text-slate-900">
                    {formatDateTime(contract.completedAt)}
                  </dd>
                </div>
              )}
            </dl>
          </Card>
        </div>
      )}

      {/* Modals */}
      <ConfirmModal
        isOpen={sendModalOpen}
        onClose={() => setSendModalOpen(false)}
        onConfirm={handleConfirmSend}
        title="Send contract to client"
        description={`Send "${contract.title}" to ${contract.clientEmail}? Once sent, contract terms and milestones cannot be edited.`}
        confirmLabel="Send contract"
        isLoading={sendMutation.isPending}
      />

      <ConfirmModal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={handleConfirmCancel}
        title="Cancel contract"
        description={`Are you sure you want to cancel "${contract.title}"? This action is permanent.`}
        confirmLabel="Cancel contract"
        confirmVariant="danger"
        isLoading={cancelMutation.isPending}
      />

      <ConfirmModal
        isOpen={acceptModalOpen}
        onClose={() => setAcceptModalOpen(false)}
        onConfirm={handleConfirmAccept}
        title="Accept contract"
        description={`Accept "${contract.title}" for ${formatCurrency(contract.totalAmount, contract.currency || 'INR')}? The contract will become active immediately.`}
        confirmLabel="Accept contract"
        isLoading={acceptMutation.isPending}
      />

      <ConfirmModal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        onConfirm={handleConfirmReject}
        title="Reject contract"
        description={`Reject "${contract.title}"? You can optionally share a reason with the freelancer.`}
        confirmLabel="Reject contract"
        confirmVariant="danger"
        isLoading={rejectMutation.isPending}
        inputLabel="Rejection reason (optional)"
        inputPlaceholder="Explain why you are declining this offer..."
        inputMaxLength={500}
      />
    </div>
  );
}

export default ContractDetail;
