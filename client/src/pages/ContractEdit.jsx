import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Edit3,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import {
  useContract,
  useDeleteContract,
  useSendContract,
  useUpdateContract,
} from '../hooks/useContracts';
import {
  useCreateMilestone,
  useDeleteMilestone,
  useReorderMilestones,
  useUpdateMilestone,
} from '../hooks/useMilestones';
import { getErrorMessage } from '../api/axios';
import {
  formatCurrency,
  formatDate,
  formatDateInput,
  paiseToRupees,
  toPaise,
} from '../utils/formatters';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/Skeleton';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmModal from '../components/common/ConfirmModal';
import MilestoneForm from '../components/milestones/MilestoneForm';
import MilestoneSummary from '../components/milestones/MilestoneSummary';

const editContractSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters long')
      .max(100, 'Title cannot exceed 100 characters'),
    description: z
      .string()
      .trim()
      .max(2000, 'Description cannot exceed 2000 characters')
      .optional(),
    clientEmail: z
      .string()
      .trim()
      .min(1, 'Client email is required')
      .email('Please provide a valid client email address'),
    totalAmount: z.coerce
      .number({ message: 'Total amount must be a valid number' })
      .min(1, 'Total amount must be at least 1'),
    currency: z.string().trim().min(1).max(10).default('INR'),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) > new Date(data.startDate);
      }
      return true;
    },
    {
      message: 'End date must be after start date',
      path: ['endDate'],
    }
  );

function ContractDetailsEditForm({ contract, onSave, isSaving }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(editContractSchema),
    defaultValues: {
      title: contract.title || '',
      description: contract.description || '',
      clientEmail: contract.clientEmail || '',
      totalAmount: contract.totalAmount ?? '',
      currency: contract.currency || 'INR',
      startDate: formatDateInput(contract.startDate),
      endDate: formatDateInput(contract.endDate),
    },
  });

  const submitDetails = (values) => {
    const payload = {
      title: values.title.trim(),
      description: values.description ? values.description.trim() : '',
      clientEmail: values.clientEmail.trim().toLowerCase(),
      totalAmount: Number(values.totalAmount),
      currency: values.currency || 'INR',
      ...(values.startDate ? { startDate: values.startDate } : {}),
      ...(values.endDate ? { endDate: values.endDate } : {}),
    };
    onSave(payload);
  };

  return (
    <form onSubmit={handleSubmit(submitDetails)} noValidate className="space-y-4">
      <Input
        label="Contract title"
        required
        error={errors.title?.message}
        {...register('title')}
      />

      <div>
        <label
          htmlFor="edit-contract-description"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Description
        </label>
        <textarea
          id="edit-contract-description"
          rows={3}
          className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          {...register('description')}
        />
        {errors.description?.message && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <Input
        label="Client email"
        type="email"
        required
        error={errors.clientEmail?.message}
        {...register('clientEmail')}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Total amount"
          type="number"
          step="0.01"
          min="1"
          required
          error={errors.totalAmount?.message}
          {...register('totalAmount')}
        />

        <Select
          label="Currency"
          options={[{ value: 'INR', label: 'INR (₹)' }]}
          error={errors.currency?.message}
          {...register('currency')}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Start date"
          type="date"
          error={errors.startDate?.message}
          {...register('startDate')}
        />

        <Input
          label="End date"
          type="date"
          error={errors.endDate?.message}
          {...register('endDate')}
        />
      </div>

      <div className="pt-2">
        <Button type="submit" isLoading={isSaving} className="w-full sm:w-auto">
          Save details
        </Button>
      </div>
    </form>
  );
}

export function ContractEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: contractRes, isLoading, isError, error } = useContract(id);
  const contract = contractRes?.data;
  const milestones = contract?.milestones || [];

  const updateContractMutation = useUpdateContract(id);
  const deleteContractMutation = useDeleteContract();
  const sendContractMutation = useSendContract(id);

  const createMilestoneMutation = useCreateMilestone(id);
  const updateMilestoneMutation = useUpdateMilestone(id);
  const deleteMilestoneMutation = useDeleteMilestone(id);
  const reorderMilestonesMutation = useReorderMilestones(id);

  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [milestoneToDelete, setMilestoneToDelete] = useState(null);
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [deleteDraftModalOpen, setDeleteDraftModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCard lines={2} />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SkeletonCard lines={5} />
          </div>
          <div className="lg:col-span-7">
            <SkeletonCard lines={6} />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !contract) {
    return (
      <Card className="mx-auto max-w-md py-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-semibold text-slate-900">Contract not found</h1>
        <p className="mt-1 text-sm text-slate-500">
          {getErrorMessage(error, 'This contract does not exist or you do not have access.')}
        </p>
        <div className="mt-5">
          <Link to="/contracts">
            <Button variant="secondary">Back to contracts</Button>
          </Link>
        </div>
      </Card>
    );
  }

  if (contract.status !== 'draft') {
    return (
      <Card className="mx-auto max-w-lg py-10 text-center">
        <div className="mx-auto mb-3 flex justify-center">
          <StatusBadge status={contract.status} type="contract" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900">
          This contract can no longer be edited
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Only draft contracts can be modified in the builder. This contract is currently{' '}
          <span className="font-medium">{contract.status}</span>.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={`/contracts/${contract._id}`}>
            <Button>Go to contract details</Button>
          </Link>
          <Link to="/contracts">
            <Button variant="secondary">Back to list</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const totalPaise = toPaise(contract.totalAmount);
  const milestonesPaise = milestones.reduce((sum, m) => sum + toPaise(m.amount), 0);
  const remainingPaise = Math.max(0, totalPaise - milestonesPaise);
  const canSend = milestones.length > 0 && milestonesPaise === totalPaise;

  const disabledSendReason =
    milestones.length === 0
      ? 'Add at least one milestone to send.'
      : milestonesPaise !== totalPaise
        ? 'Milestone amounts must match the contract total exactly.'
        : '';

  const openAddMilestone = () => {
    setEditingMilestone(null);
    setMilestoneModalOpen(true);
  };

  const openEditMilestone = (milestone) => {
    setEditingMilestone(milestone);
    setMilestoneModalOpen(true);
  };

  const handleMilestoneSubmit = async (payload) => {
    try {
      if (editingMilestone) {
        await updateMilestoneMutation.mutateAsync({
          milestoneId: editingMilestone._id,
          payload,
        });
      } else {
        await createMilestoneMutation.mutateAsync(payload);
      }
      setMilestoneModalOpen(false);
      setEditingMilestone(null);
    } catch {
      // Error toast handled by mutation
    }
  };

  const handleMoveMilestone = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= milestones.length) return;

    const reordered = [...milestones];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    reorderMilestonesMutation.mutate(reordered.map((m) => m._id));
  };

  const handleConfirmDeleteMilestone = async () => {
    if (!milestoneToDelete) return;
    try {
      await deleteMilestoneMutation.mutateAsync(milestoneToDelete._id);
      setMilestoneToDelete(null);
    } catch {
      // Error toast handled by mutation
    }
  };

  const handleConfirmSend = async () => {
    try {
      await sendContractMutation.mutateAsync();
      setSendModalOpen(false);
      navigate(`/contracts/${contract._id}`, { replace: true });
    } catch {
      // Error toast handled by mutation
    }
  };

  const handleConfirmDeleteDraft = async () => {
    try {
      await deleteContractMutation.mutateAsync(contract._id);
      setDeleteDraftModalOpen(false);
      navigate('/contracts', { replace: true });
    } catch {
      // Error toast handled by mutation
    }
  };

  const editingRemainingBalance = editingMilestone
    ? paiseToRupees(remainingPaise + toPaise(editingMilestone.amount))
    : paiseToRupees(remainingPaise);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/contracts/${contract._id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to contract
        </Link>
        <StatusBadge status={contract.status} type="contract" />
      </div>

      <PageHeader
        title={`Edit draft: ${contract.title}`}
        description="Update contract details and organize milestones before sending to your client."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDeleteDraftModalOpen(true)}
              disabled={deleteContractMutation.isPending}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete draft
            </Button>
            <Button
              size="sm"
              onClick={() => setSendModalOpen(true)}
              disabled={!canSend || sendContractMutation.isPending}
              title={disabledSendReason || 'Send contract to client'}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Send to client
            </Button>
          </div>
        }
      />

      {!canSend && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
          {disabledSendReason}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Contract Details */}
        <div className="lg:col-span-5">
          <Card>
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              Contract details
            </h2>
            <ContractDetailsEditForm
              key={contract.updatedAt}
              contract={contract}
              onSave={(payload) => updateContractMutation.mutate(payload)}
              isSaving={updateContractMutation.isPending}
            />
          </Card>
        </div>

        {/* Right: Milestones */}
        <div className="space-y-4 lg:col-span-7">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Milestones ({milestones.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Break the contract amount into ordered deliverables
                </p>
              </div>
              <Button size="sm" onClick={openAddMilestone}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add milestone
              </Button>
            </div>

            <MilestoneSummary
              milestones={milestones}
              contractTotal={contract.totalAmount}
              currency={contract.currency || 'INR'}
            />

            {milestones.length === 0 ? (
              <EmptyState
                title="No milestones yet"
                description="Add your first milestone to allocate the contract budget."
                action={
                  <Button size="sm" onClick={openAddMilestone}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add first milestone
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-3">
                {milestones.map((milestone, index) => (
                  <li
                    key={milestone._id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                            {milestone.order}
                          </span>
                          <h3 className="text-sm font-semibold text-slate-900">
                            {milestone.title}
                          </h3>
                        </div>
                        {milestone.description && (
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                            {milestone.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="font-semibold text-slate-800">
                            {formatCurrency(milestone.amount, contract.currency || 'INR')}
                          </span>
                          <span>Due: {formatDate(milestone.dueDate)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveMilestone(index, -1)}
                          disabled={index === 0 || reorderMilestonesMutation.isPending}
                          aria-label={`Move ${milestone.title} up`}
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveMilestone(index, 1)}
                          disabled={
                            index === milestones.length - 1 ||
                            reorderMilestonesMutation.isPending
                          }
                          aria-label={`Move ${milestone.title} down`}
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditMilestone(milestone)}
                          aria-label={`Edit ${milestone.title}`}
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white hover:text-indigo-600 cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMilestoneToDelete(milestone)}
                          aria-label={`Delete ${milestone.title}`}
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Add / Edit Milestone Modal */}
      <Modal
        isOpen={milestoneModalOpen}
        onClose={() => {
          setMilestoneModalOpen(false);
          setEditingMilestone(null);
        }}
        title={editingMilestone ? 'Edit milestone' : 'Add milestone'}
      >
        {milestoneModalOpen && (
          <MilestoneForm
            initialValues={editingMilestone}
            remainingBalance={editingRemainingBalance}
            currency={contract.currency || 'INR'}
            onSubmit={handleMilestoneSubmit}
            onCancel={() => {
              setMilestoneModalOpen(false);
              setEditingMilestone(null);
            }}
            isLoading={
              createMilestoneMutation.isPending || updateMilestoneMutation.isPending
            }
            submitLabel={editingMilestone ? 'Update milestone' : 'Add milestone'}
          />
        )}
      </Modal>

      {/* Delete Milestone Confirm Modal */}
      <ConfirmModal
        isOpen={Boolean(milestoneToDelete)}
        onClose={() => setMilestoneToDelete(null)}
        onConfirm={handleConfirmDeleteMilestone}
        title="Delete milestone"
        description={`Are you sure you want to delete "${milestoneToDelete?.title}"? Remaining milestones will be renumbered automatically.`}
        confirmLabel="Delete milestone"
        confirmVariant="danger"
        isLoading={deleteMilestoneMutation.isPending}
      />

      {/* Send Contract Confirm Modal */}
      <ConfirmModal
        isOpen={sendModalOpen}
        onClose={() => setSendModalOpen(false)}
        onConfirm={handleConfirmSend}
        title="Send contract to client"
        description={`Send "${contract.title}" (${formatCurrency(contract.totalAmount, contract.currency || 'INR')}) to ${contract.clientEmail}? Once sent, milestones and contract amounts are locked.`}
        confirmLabel="Send contract"
        confirmVariant="primary"
        isLoading={sendContractMutation.isPending}
      />

      {/* Delete Draft Confirm Modal */}
      <ConfirmModal
        isOpen={deleteDraftModalOpen}
        onClose={() => setDeleteDraftModalOpen(false)}
        onConfirm={handleConfirmDeleteDraft}
        title="Delete contract draft"
        description={`Delete "${contract.title}" permanently? This action cannot be undone.`}
        confirmLabel="Delete draft"
        confirmVariant="danger"
        isLoading={deleteContractMutation.isPending}
      />
    </div>
  );
}

export default ContractEdit;
