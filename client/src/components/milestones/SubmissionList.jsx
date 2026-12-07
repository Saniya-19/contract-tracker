import { useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FileText,
  Link2,
  Trash2,
} from 'lucide-react';
import {
  useDeleteSubmission,
  useSubmissions,
} from '../../hooks/useSubmissions';
import { getErrorMessage } from '../../api/axios';
import {
  formatDateTime,
  formatFileSize,
  timeAgo,
} from '../../utils/formatters';
import Spinner from '../ui/Spinner';
import Button from '../ui/Button';
import ConfirmModal from '../common/ConfirmModal';

export function SubmissionList({
  contractId,
  milestone,
  isFreelancer,
  contractStatus,
}) {
  const [submissionToDelete, setSubmissionToDelete] = useState(null);
  const { data, isLoading, isError, error, refetch } = useSubmissions(
    contractId,
    milestone._id,
    true
  );
  const deleteSubmissionMutation = useDeleteSubmission(contractId, milestone._id);

  const currentRound = (milestone.revisionCount ?? 0) + 1;
  const canDeleteCurrentRound =
    isFreelancer &&
    contractStatus === 'active' &&
    milestone.status === 'in_progress';

  if (isLoading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner size="sm" label="Loading deliverables..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <AlertCircle className="h-5 w-5 text-rose-500" aria-hidden="true" />
        <p className="text-xs text-slate-600">
          {getErrorMessage(error, 'Failed to load deliverables')}
        </p>
        <Button size="sm" variant="secondary" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const grouped = data?.grouped || {};
  const roundKeys = Object.keys(grouped).sort((a, b) => Number(b) - Number(a));

  if (roundKeys.length === 0) {
    return (
      <p className="py-4 text-center text-xs text-slate-500">
        No deliverables uploaded for this milestone yet.
      </p>
    );
  }

  const handleConfirmDelete = async () => {
    if (!submissionToDelete) return;
    try {
      await deleteSubmissionMutation.mutateAsync(submissionToDelete._id);
      setSubmissionToDelete(null);
    } catch {
      // Handled by mutation error toast
    }
  };

  return (
    <div className="space-y-4">
      {roundKeys.map((roundKey) => {
        const roundNumber = Number(roundKey);
        const items = grouped[roundKey] || [];
        const isCurrentRound = roundNumber === currentRound;

        return (
          <div key={roundKey} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Round {roundNumber}
              </span>
              {isCurrentRound && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                  Current
                </span>
              )}
            </div>

            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {items.map((sub) => {
                const isFile = sub.type === 'file';
                const href = isFile ? sub.fileUrl : sub.linkUrl;
                const displayTitle = isFile
                  ? sub.originalName || 'Uploaded file'
                  : sub.linkUrl;
                const allowDelete = canDeleteCurrentRound && isCurrentRound;

                return (
                  <li
                    key={sub._id}
                    className="flex items-start justify-between gap-3 p-3"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        {isFile ? (
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Link2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline break-all"
                        >
                          <span className="truncate">{displayTitle}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                        {sub.note && (
                          <p className="mt-0.5 text-xs text-slate-600">{sub.note}</p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                          <span>{sub.submittedBy?.name || 'Freelancer'}</span>
                          {isFile && sub.size ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{formatFileSize(sub.size)}</span>
                            </>
                          ) : null}
                          <span aria-hidden="true">·</span>
                          <time
                            dateTime={sub.createdAt}
                            title={formatDateTime(sub.createdAt)}
                          >
                            {timeAgo(sub.createdAt)}
                          </time>
                        </div>
                      </div>
                    </div>

                    {allowDelete && (
                      <button
                        type="button"
                        onClick={() => setSubmissionToDelete(sub)}
                        aria-label={`Delete ${displayTitle}`}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <ConfirmModal
        isOpen={Boolean(submissionToDelete)}
        onClose={() => setSubmissionToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete deliverable"
        description={`Remove "${submissionToDelete?.originalName || submissionToDelete?.linkUrl}" from this round?`}
        confirmLabel="Delete"
        confirmVariant="danger"
        isLoading={deleteSubmissionMutation.isPending}
      />
    </div>
  );
}

export default SubmissionList;
