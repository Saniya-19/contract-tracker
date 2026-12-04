export const CONTRACT_STATUSES = {
  draft: {
    label: 'Draft',
    colorClass: 'bg-slate-100 text-slate-700 ring-slate-200',
    dotClass: 'bg-slate-400',
  },
  pending: {
    label: 'Pending Approval',
    colorClass: 'bg-amber-50 text-amber-700 ring-amber-200',
    dotClass: 'bg-amber-500',
  },
  active: {
    label: 'Active',
    colorClass: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  completed: {
    label: 'Completed',
    colorClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  rejected: {
    label: 'Rejected',
    colorClass: 'bg-rose-50 text-rose-700 ring-rose-200',
    dotClass: 'bg-rose-500',
  },
  cancelled: {
    label: 'Cancelled',
    colorClass: 'bg-zinc-100 text-zinc-600 ring-zinc-200',
    dotClass: 'bg-zinc-400',
  },
};

export const MILESTONE_STATUSES = {
  pending: {
    label: 'Pending',
    colorClass: 'bg-slate-100 text-slate-700 ring-slate-200',
    dotClass: 'bg-slate-400',
  },
  in_progress: {
    label: 'In Progress',
    colorClass: 'bg-blue-50 text-blue-700 ring-blue-200',
    dotClass: 'bg-blue-500',
  },
  submitted: {
    label: 'Submitted',
    colorClass: 'bg-amber-50 text-amber-700 ring-amber-200',
    dotClass: 'bg-amber-500',
  },
  revision_requested: {
    label: 'Revision Requested',
    colorClass: 'bg-orange-50 text-orange-700 ring-orange-200',
    dotClass: 'bg-orange-500',
  },
  approved: {
    label: 'Approved',
    colorClass: 'bg-teal-50 text-teal-700 ring-teal-200',
    dotClass: 'bg-teal-500',
  },
  paid: {
    label: 'Paid',
    colorClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dotClass: 'bg-emerald-500',
  },
};

export const STATUS_CONFIG = {
  contract: CONTRACT_STATUSES,
  milestone: MILESTONE_STATUSES,
};

export const ROLE_LABELS = {
  freelancer: 'Freelancer',
  client: 'Client',
};
