import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { useCreateContract } from '../hooks/useContracts';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';

const createContractFormSchema = z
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

export function ContractNew() {
  const navigate = useNavigate();
  const createContractMutation = useCreateContract();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createContractFormSchema),
    defaultValues: {
      title: '',
      description: '',
      clientEmail: '',
      totalAmount: '',
      currency: 'INR',
      startDate: '',
      endDate: '',
    },
  });

  const onSubmit = async (values) => {
    const payload = {
      title: values.title.trim(),
      clientEmail: values.clientEmail.trim().toLowerCase(),
      totalAmount: Number(values.totalAmount),
      currency: values.currency || 'INR',
      ...(values.description?.trim() ? { description: values.description.trim() } : {}),
      ...(values.startDate ? { startDate: values.startDate } : {}),
      ...(values.endDate ? { endDate: values.endDate } : {}),
    };

    try {
      const res = await createContractMutation.mutateAsync(payload);
      const createdId = res?.data?._id;
      if (createdId) {
        navigate(`/contracts/${createdId}/edit`, { replace: true });
      }
    } catch {
      // Handled by mutation error toast
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/contracts"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to contracts
        </Link>
      </div>

      <PageHeader
        title="Create new contract"
        description="Start with a draft agreement. Next, you'll add milestones before sending it to your client."
      />

      <Card padding="lg">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <Input
            label="Contract title"
            placeholder="e.g., E-Commerce Website Redesign"
            required
            error={errors.title?.message}
            {...register('title')}
          />

          <div>
            <label
              htmlFor="contract-description"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Scope &amp; description
            </label>
            <textarea
              id="contract-description"
              rows={4}
              placeholder="Outline key deliverables, expectations, and project scope..."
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
            placeholder="client@example.com"
            hint="If the client already has an account, they'll be linked automatically."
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
              placeholder="75000"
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

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Link to="/contracts">
              <Button
                type="button"
                variant="secondary"
                className="w-full sm:w-auto"
                disabled={createContractMutation.isPending}
              >
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              isLoading={createContractMutation.isPending}
              className="w-full sm:w-auto"
            >
              Create draft &amp; add milestones
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default ContractNew;
