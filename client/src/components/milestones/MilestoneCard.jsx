import { useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Paperclip,
  Play,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  useApproveMilestone,
  useMarkMilestonePaid,
  useRequestMilestoneRevision,
  useStartMilestone,
  useSubmitMilestone,
} from '../../hooks/useMilestones';
import { formatCurrency, formatDate } from '../../utils/formatters';
import Card from '../ui/Card';
import Button from '../ui/Button';
import StatusBadge from '../common/StatusBadge';
import DeadlineBadge from '../common/DeadlineBadge';
import ConfirmModal from '../common/ConfirmModal';
import SubmissionList from './SubmissionList';
import SubmissionForm from './SubmissionForm';

export function MilestoneCard({
  contractId,
  contractStatus,
  currency = 'INR',
  milestone,
  allMilestones = [],
  userRole,
}) {
  const isActiveContract = contractStatus === 'active';
  const isFreelancer = userRole === 'freelancer';
  const isClient = userRole === 'client';

  const shouldDefaultExpand =
    isActiveContract &&
    ['in_progress', 'submitted', 'revision_requested'].includes(milestone.status);

  const [submissionsOpen, setSubmissionsOpen] = useState(shouldDefaultExpand);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [revisionModalOpen, setRevisionModalOpen] = useState(false);
  const [paidModalOpen, setPaidModalOpen] = useState(false);

  const startMutation = useStartMilestone(contractId);
  const submitMutation = useSubmitMilestone(contractId);
  const approveMutation = useApproveMilestone(contractId);
  const revisionMutation = useRequestMilestoneRevision(contractId);
  const markPaidMutation = useMarkMilestonePaid(contractId);

  const earlierIncomplete = allMilestones.find(
    (m) => m.order < milestone.order && !['approved', 'paid'].includes(m.status)
  );
  const canStart =
    isFreelancer &&
    isActiveContract &&
    (milestone.status === 'pending' || milestone.status === 'revision_requested') &&
    !earlierIncomplete;

  const submissionCount = milestone.submissionCount ?? 0;
  const canSubmit =
    isFreelancer &&
    isActiveContract &&
    milestone.status === 'in_progress' &&
    submissionCount > 0;

  const currentRound = (milestone.revisionCount ?? 0) + 1;

  const handleSubmitForApproval = async (submissionNote) => {
    try {
      await submitMutation.mutateAsync({
        milestoneId: milestone._id,
        payload: submissionNote ? { submissionNote } : {},
      });
      setSubmitModalOpen(false);
    } catch {
      // Handled by mutation error toast
    }
  };

  const handleApprove = async () => {
    try {
      await approveMutation.mutateAsync(milestone._id);
      setApproveModalOpen(false);
    } catch {
      // Handled by mutation error toast
    }
  };

  const handleRequestRevision = async (revisionNotes) => {
    try {
      await revisionMutation.mutateAsync({
        milestoneId: milestone._id,
        payload: { revisionNotes },
      });
      setRevisionModalOpen(false);
    } catch {
      // Handled by mutation error toast
    }
  };

  const handleMarkPaid = async (paymentReference) => {
    try {
      await markPaidMutation.mutateAsync({
        milestoneId: milestone._id,
        payload: paymentReference ? { paymentReference } : {},
      });
      setPaidModalOpen(false);
    } catch {
      // Handled by mutation error toast
    }
  };

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="p-5 sm:p-6 space-y-4">
        {/* Top Row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                {milestone.order}
              </span>
              <h3 className="text-base font-semibold text-slate-900">
                {milestone.title}
              </h3>
              <StatusBadge status={milestone.status} type="milestone" />
            </div>

            {milestone.description && (
              <p className="text-sm leading-relaxed text-slate-600">
                {milestone.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end shrink-0">
            <p className="text-lg font-bold text-slate-900">
              {formatCurrency(milestone.amount, currency)}
            </p>
            <DeadlineBadge dueDate={milestone.dueDate} status={milestone.status} />
          </div>
        </div>

        {/* Metadata & Notes */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
            {submissionCount} {submissionCount === 1 ? 'deliverable' : 'deliverables'} (Round{' '}
            {currentRound})
          </span>
          {milestone.submittedAt && (
            <span>Submitted {formatDate(milestone.submittedAt)}</span>
          )}
          {milestone.approvedAt && (
            <span>Approved {formatDate(milestone.approvedAt)}</span>
          )}
          {milestone.paidAt && (
            <span>
              Paid {formatDate(milestone.paidAt)}
              {milestone.paymentReference ? ` · Ref: ${milestone.paymentReference}` : ''}
            </span>
          )}
        </div>

        {milestone.submissionNote && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            <span className="font-semibold">Submission note: </span>
            {milestone.submissionNote}
          </div>
        )}

        {milestone.revisionNotes && (
          <div
            role="note"
            className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <span className="font-semibold">Revision requested: </span>
              {milestone.revisionNotes}
            </div>
          </div>
        )}

        {/* Action Bar */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => setSubmissionsOpen((prev) => !prev)}
            aria-expanded={submissionsOpen}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded px-1 py-0.5 cursor-pointer self-start"
          >
            {submissionsOpen ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
            {submissionsOpen ? 'Hide deliverables' : 'View deliverables'}
          </button>

          {isActiveContract && (
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <div className="flex flex-wrap items-center gap-2">
                {isFreelancer &&
                  (milestone.status === 'pending' ||
                    milestone.status === 'revision_requested') && (
                    <Button
                      size="sm"
                      disabled={!canStart || startMutation.isPending}
                      isLoading={startMutation.isPending}
                      onClick={() =>
                        startMutation.mutate(milestone._id, {
                          onSuccess: () => setSubmissionsOpen(true),
                        })
                      }
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      {milestone.status === 'revision_requested'
                        ? 'Resume work'
                        : 'Start work'}
                    </Button>
                  )}

                {isFreelancer && milestone.status === 'in_progress' && (
                  <Button
                    size="sm"
                    disabled={!canSubmit || submitMutation.isPending}
                    onClick={() => setSubmitModalOpen(true)}
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Submit for approval
                  </Button>
                )}

                {isClient && milestone.status === 'submitted' && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setRevisionModalOpen(true)}
                      disabled={revisionMutation.isPending || approveMutation.isPending}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Request revision
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => setApproveModalOpen(true)}
                      disabled={approveMutation.isPending || revisionMutation.isPending}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Approve
                    </Button>
                  </>
                )}

                {isClient && milestone.status === 'approved' && (
                  <Button
                    size="sm"
                    onClick={() => setPaidModalOpen(true)}
                    disabled={markPaidMutation.isPending}
                  >
                    <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark as paid
                  </Button>
                )}
              </div>

              {isFreelancer &&
                (milestone.status === 'pending' ||
                  milestone.status === 'revision_requested') &&
                earlierIncomplete && (
                  <p className="text-xs text-slate-500">
                    Complete the previous milestone (#{earlierIncomplete.order}) first.
                  </p>
                )}

              {isFreelancer &&
                milestone.status === 'in_progress' &&
                submissionCount === 0 && (
                  <p className="text-xs text-amber-700">
                    Add at least one file or link deliverable before submitting.
                  </p>
                )}
            </div>
          )}
        </div>
      </div>

      {/* Expandable Submissions Panel */}
      {submissionsOpen && (
        <div className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-6 space-y-4">
          {isFreelancer && isActiveContract && milestone.status === 'in_progress' && (
            <SubmissionForm contractId={contractId} milestoneId={milestone._id} />
          )}

          <SubmissionList
            contractId={contractId}
            milestone={milestone}
            isFreelancer={isFreelancer}
            contractStatus={contractStatus}
          />
        </div>
      )}

      {/* Modals */}
      <ConfirmModal
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        onConfirm={handleSubmitForApproval}
        title="Submit milestone for approval"
        description={`Submit "${milestone.title}" (${submissionCount} deliverable${submissionCount === 1 ? '' : 's'}) to the client for review?`}
        confirmLabel="Submit for approval"
        isLoading={submitMutation.isPending}
        inputLabel="Submission note (optional)"
        inputPlaceholder="Summarize what was delivered..."
        inputMaxLength={1000}
      />

      <ConfirmModal
        isOpen={approveModalOpen}
        onClose={() => setApproveModalOpen(false)}
        onConfirm={handleApprove}
        title="Approve milestone"
        description={`Approve "${milestone.title}" for ${formatCurrency(milestone.amount, currency)}? You can mark it as paid right after approving.`}
        confirmLabel="Approve milestone"
        isLoading={approveMutation.isPending}
      />

      <ConfirmModal
        isOpen={revisionModalOpen}
        onClose={() => setRevisionModalOpen(false)}
        onConfirm={handleRequestRevision}
        title="Request revision"
        description={`Provide clear feedback for "${milestone.title}" so the freelancer knows what to update.`}
        confirmLabel="Send revision request"
        confirmVariant="danger"
        isLoading={revisionMutation.isPending}
        inputLabel="Revision notes"
        inputPlaceholder="Describe the changes needed (at least 5 characters)..."
        inputRequired
        inputMinLength={5}
        inputMaxLength={1000}
      />

      <ConfirmModal
        isOpen={paidModalOpen}
        onClose={() => setPaidModalOpen(false)}
        onConfirm={handleMarkPaid}
        title="Mark milestone as paid"
        description={`Confirm payment of ${formatCurrency(milestone.amount, currency)} for "${milestone.title}". If this is the final milestone, the contract will automatically complete.`}
        confirmLabel="Confirm payment"
        isLoading={markPaidMutation.isPending}
        inputLabel="Payment reference (optional)"
        inputPlaceholder="e.g., UPI-REF-123456"
        inputType="text"
        inputMaxLength={100}
      />
    </Card>
  );
}

export default MilestoneCard;
