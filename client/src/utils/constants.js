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

export const ALLOWED_SUBMISSION_EXTENSIONS = [
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.zip',
  '.doc',
  '.docx',
  '.txt',
  '.md',
];

export const ALLOWED_SUBMISSION_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'text/x-markdown',
]);

export const MAX_SUBMISSION_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const ACTIVITY_ACTION_STYLES = {
  CONTRACT_CREATED: { tone: 'slate', category: 'contract_create' },
  CONTRACT_UPDATED: { tone: 'slate', category: 'edit' },
  CONTRACT_SENT: { tone: 'amber', category: 'send' },
  CONTRACT_ACCEPTED: { tone: 'indigo', category: 'approve' },
  CONTRACT_REJECTED: { tone: 'rose', category: 'reject' },
  CONTRACT_CANCELLED: { tone: 'zinc', category: 'cancel' },
  CONTRACT_COMPLETED: { tone: 'emerald', category: 'complete' },
  MILESTONE_ADDED: { tone: 'slate', category: 'milestone_add' },
  MILESTONE_UPDATED: { tone: 'slate', category: 'edit' },
  MILESTONE_DELETED: { tone: 'rose', category: 'delete' },
  MILESTONES_REORDERED: { tone: 'slate', category: 'reorder' },
  MILESTONE_STARTED: { tone: 'blue', category: 'start' },
  MILESTONE_SUBMITTED: { tone: 'amber', category: 'submit' },
  MILESTONE_APPROVED: { tone: 'teal', category: 'approve' },
  MILESTONE_REVISION_REQUESTED: { tone: 'orange', category: 'revision' },
  MILESTONE_PAID: { tone: 'emerald', category: 'paid' },
  SUBMISSION_ADDED: { tone: 'indigo', category: 'upload' },
  SUBMISSION_DELETED: { tone: 'rose', category: 'delete' },
};
