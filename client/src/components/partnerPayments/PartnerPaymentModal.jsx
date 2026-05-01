import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, DollarSign, FileText, User2, X } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const partnerPaymentSchema = z.object({
  partnerName: z.string().trim().min(2, 'Partner name is required').max(120, 'Partner name is too long'),
  amount: z.coerce.number().min(0, 'Amount cannot be negative'),
  reason: z.string().trim().min(2, 'Reason is required').max(500, 'Reason cannot exceed 500 characters'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  status: z.enum(['Paid', 'Pending']),
});

const emptyValues = {
  partnerName: '',
  amount: 0,
  reason: '',
  paymentDate: new Date().toISOString().slice(0, 10),
  status: 'Pending',
};

export default function PartnerPaymentModal({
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
    resolver: zodResolver(partnerPaymentSchema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    if (initialValues) {
      reset({
        ...initialValues,
        paymentDate: initialValues.paymentDate
          ? new Date(initialValues.paymentDate).toISOString().slice(0, 10)
          : emptyValues.paymentDate,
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
            <h3 className="text-lg font-semibold">
              {mode === 'edit' ? 'Edit Partner Payment' : 'Add New Partner Payment'}
            </h3>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Track partner disbursements, payment status, and accounting reason.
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
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Partner Name</label>
              <div className="relative">
                <User2 className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input className={`${fieldClass} pl-10`} placeholder="Ali Logistics Ltd" {...register('partnerName')} />
              </div>
              {errors.partnerName ? <p className="mt-1 text-xs text-rose-500">{errors.partnerName.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Amount (USD)</label>
              <div className="relative">
                <DollarSign className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input type="number" min="0" step="0.01" className={`${fieldClass} pl-10`} {...register('amount')} />
              </div>
              {errors.amount ? <p className="mt-1 text-xs text-rose-500">{errors.amount.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Payment Date</label>
              <div className="relative">
                <CalendarDays className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input type="date" className={`${fieldClass} pl-10`} {...register('paymentDate')} />
              </div>
              {errors.paymentDate ? <p className="mt-1 text-xs text-rose-500">{errors.paymentDate.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Payment Status</label>
              <select className={fieldClass} {...register('status')}>
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
              {errors.status ? <p className="mt-1 text-xs text-rose-500">{errors.status.message}</p> : null}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Reason / Notes</label>
              <div className="relative">
                <FileText className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <textarea
                  rows={4}
                  className={`${fieldClass} pl-10`}
                  placeholder="Describe why this payment is issued"
                  {...register('reason')}
                />
              </div>
              {errors.reason ? <p className="mt-1 text-xs text-rose-500">{errors.reason.message}</p> : null}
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
              {isSubmitting ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Add Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}