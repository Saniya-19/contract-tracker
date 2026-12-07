import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, User } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';
import Card from '../ui/Card';
import StatusBadge from '../common/StatusBadge';
import ProgressBar from '../common/ProgressBar';

export function ContractCard({ contract, userRole }) {
  const otherParty =
    userRole === 'freelancer'
      ? contract.client?.name || contract.clientEmail
      : contract.freelancer?.name || contract.freelancer?.email || 'Freelancer';

  const otherPartyLabel = userRole === 'freelancer' ? 'Client' : 'Freelancer';

  const progress = contract.progress;
  const completedCount = progress ? (progress.approved || 0) + (progress.paid || 0) : 0;

  return (
    <Link
      to={`/contracts/${contract._id}`}
      className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
    >
      <Card className="h-full transition-all group-hover:border-indigo-200 group-hover:shadow-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-indigo-600">
                {contract.title}
              </h3>
              <StatusBadge status={contract.status} type="contract" />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>
                  {otherPartyLabel}:{' '}
                  <strong className="font-medium text-slate-700">{otherParty}</strong>
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>End: {formatDate(contract.endDate)}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
            <p className="text-lg font-bold tracking-tight text-slate-900">
              {formatCurrency(contract.totalAmount, contract.currency || 'INR')}
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 group-hover:translate-x-0.5 transition-transform">
              View details
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          {progress ? (
            <ProgressBar
              size="sm"
              value={progress.percentComplete}
              tone={progress.percentComplete === 100 ? 'emerald' : 'indigo'}
              label={`Milestones (${completedCount}/${progress.total} approved/paid)`}
              showPercentage
            />
          ) : contract.status === 'completed' ? (
            <ProgressBar
              size="sm"
              value={100}
              tone="emerald"
              label="All milestones completed & paid"
              showPercentage
            />
          ) : (
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Created {formatDate(contract.createdAt)}</span>
              <span>Open to view milestone progress</span>
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}

export default ContractCard;
