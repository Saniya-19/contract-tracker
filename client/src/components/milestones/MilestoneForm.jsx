import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { formatCurrency, formatDateInput } from '../../utils/formatters';
import Input from '../ui/Input';
import Button from '../ui/Button';

const milestoneSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters long')
    .max(100, 'Title cannot exceed 100 characters'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description cannot exceed 1000 characters')
    .optional(),
  amount: z.coerce
    .number({ message: 'Amount must be a valid number' })
    .min(1, 'Amount must be at least 1'),
  dueDate: z.string().min(1, 'Due date is required'),
});

export function MilestoneForm({
  initialValues = null,
  remainingBalance = null,
  currency = 'INR',
  onSubmit,
  onCancel,
  isLoading = false,
  submitLabel = 'Save milestone',
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(milestoneSchema),
    defaultValues: {
      title: initialValues?.title || '',
      description: initialValues?.description || '',
      amount: initialValues?.amount ?? '',
      dueDate: formatDateInput(initialValues?.dueDate),
    },
  });

  const handleFormSubmit = (values) => {
    onSubmit({
      title: values.title.trim(),
      description: values.description ? values.description.trim() : '',
      amount: Number(values.amount),
      dueDate: values.dueDate,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
      <Input
        label="Milestone title"
        placeholder="e.g., Wireframes & UI Design"
        required
        error={errors.title?.message}
        {...register('title')}
      />

      <div>
        <label
          htmlFor="milestone-description"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Description
        </label>
        <textarea
          id="milestone-description"
          rows={3}
          placeholder="Deliverables and acceptance criteria for this milestone..."
          className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          {...register('description')}
        />
        {errors.description?.message && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={`Amount (${currency})`}
          type="number"
          step="0.01"
          min="1"
          placeholder="25000"
          required
          hint={
            remainingBalance !== null
              ? `Available balance: ${formatCurrency(remainingBalance, currency)}`
              : undefined
          }
          error={errors.amount?.message}
          {...register('amount')}
        />

        <Input
          label="Due date"
          type="date"
          required
          error={errors.dueDate?.message}
          {...register('dueDate')}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={isLoading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default MilestoneForm;
