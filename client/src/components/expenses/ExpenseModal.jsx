import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, DollarSign, FileText, X } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

export const expenseCategories = [
  'Accounting',
  'Salaries & Wages',
  'Logistics & Shipping',
  'Marketing Tools',
  'Software & Subscriptions',
  'Office Rent',
  'Utilities',
  'Travel',
  'Miscellaneous',
];

const expenseSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  category: z.enum(expenseCategories),
  amount: z.coerce.number().min(0, 'Amount cannot be negative'),
  notes: z.string().trim().max(500, 'Notes cannot exceed 500 characters').optional(),
});

const emptyValues = {
  date: new Date().toISOString().slice(0, 10),
  category: 'Salaries & Wages',
  amount: 0,
  notes: '',
};

export default function ExpenseModal({
  open,
  isDark,
  mode,
  initialValues,
  onClose,
  onSave,
  submitError,
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    if (initialValues) {
      reset({
        ...initialValues,
        date: initialValues.date ? new Date(initialValues.date).toISOString().slice(0, 10) : emptyValues.date,
      });
      return;
    }

    reset(emptyValues);
  }, [open, initialValues, reset]);

  const onSubmit = async (formValues) => {
    try {
      await onSave({ ...formValues, id: initialValues?.id });
      onClose();
    } catch {
      return;
    }
  };

  if (!open) {
    return null;
  }

  const fieldClass = `w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${
    isDark
      ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:border-violet-500'
      : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-violet-500'
  }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div
        className={`w-full max-w-2xl rounded-2xl border p-5 ${
          isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-300 bg-white text-slate-900'
        }`}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">{mode === 'edit' ? 'Edit Expense' : 'Add New Expense'}</h3>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Track operational and business expenses with accounting-grade detail.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-2 transition ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitError ? (
            <div
              className={`rounded-xl border px-3 py-2.5 text-sm ${
                isDark ? 'border-rose-900/60 bg-rose-950/40 text-rose-300' : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {submitError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Date</label>
              <div className="relative">
                <CalendarDays className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input type="date" className={`${fieldClass} pl-10`} {...register('date')} />
              </div>
              {errors.date ? <p className="mt-1 text-xs text-rose-500">{errors.date.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Category</label>
              <select className={fieldClass} {...register('category')}>
                {expenseCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {errors.category ? <p className="mt-1 text-xs text-rose-500">{errors.category.message}</p> : null}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Amount (USD)</label>
              <div className="relative">
                <DollarSign className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input type="number" step="0.01" min="0" className={`${fieldClass} pl-10`} {...register('amount')} />
              </div>
              {errors.amount ? <p className="mt-1 text-xs text-rose-500">{errors.amount.message}</p> : null}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Notes / Description</label>
              <div className="relative">
                <FileText className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <textarea
                  rows={4}
                  className={`${fieldClass} pl-10`}
                  placeholder="Brief note about this expense"
                  {...register('notes')}
                />
              </div>
              {errors.notes ? <p className="mt-1 text-xs text-rose-500">{errors.notes.message}</p> : null}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl border px-4 py-2 text-sm font-medium ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-70"
            >
              {isSubmitting ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
