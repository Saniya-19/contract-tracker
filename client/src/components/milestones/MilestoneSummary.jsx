import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { formatCurrency, paiseToRupees, toPaise } from '../../utils/formatters';
import ProgressBar from '../common/ProgressBar';

export function MilestoneSummary({
  milestones = [],
  contractTotal = 0,
  currency = 'INR',
}) {
  const milestonesPaise = milestones.reduce(
    (sum, m) => sum + toPaise(m.amount),
    0
  );
  const contractPaise = toPaise(contractTotal);
  const remainingPaise = contractPaise - milestonesPaise;

  const isExactMatch = milestones.length > 0 && remainingPaise === 0;
  const isOver = remainingPaise < 0;

  const percent =
    contractPaise > 0
      ? Math.min(100, Math.round((milestonesPaise / contractPaise) * 100))
      : 0;

  const tone = isExactMatch ? 'emerald' : isOver ? 'rose' : 'amber';

  const containerStyle = isExactMatch
    ? 'border-emerald-200 bg-emerald-50/70'
    : isOver
      ? 'border-rose-200 bg-rose-50/70'
      : 'border-amber-200 bg-amber-50/70';

  const textStyle = isExactMatch
    ? 'text-emerald-800'
    : isOver
      ? 'text-rose-800'
      : 'text-amber-800';

  return (
    <div className={['rounded-xl border p-4 space-y-3', containerStyle].join(' ')}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-slate-600">Milestones total</p>
          <p className="mt-0.5 text-base font-bold text-slate-900">
            {formatCurrency(paiseToRupees(milestonesPaise), currency)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-600">Contract total</p>
          <p className="mt-0.5 text-base font-bold text-slate-900">
            {formatCurrency(paiseToRupees(contractPaise), currency)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-600">Remaining</p>
          <p className={['mt-0.5 text-base font-bold', textStyle].join(' ')}>
            {formatCurrency(paiseToRupees(remainingPaise), currency)}
          </p>
        </div>
      </div>

      <ProgressBar value={percent} tone={tone} size="md" />

      <div className={['flex items-center gap-2 text-xs font-medium', textStyle].join(' ')}>
        {isExactMatch ? (
          <>
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Milestones match the contract total. Ready to send to client.</span>
          </>
        ) : isOver ? (
          <>
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Milestones exceed contract total by{' '}
              {formatCurrency(paiseToRupees(Math.abs(remainingPaise)), currency)}.
            </span>
          </>
        ) : (
          <>
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {milestones.length === 0
                ? 'Add at least one milestone matching the contract total before sending.'
                : `Allocate the remaining ${formatCurrency(paiseToRupees(remainingPaise), currency)} to send this contract.`}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export default MilestoneSummary;
