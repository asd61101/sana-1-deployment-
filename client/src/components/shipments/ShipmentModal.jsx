import { zodResolver } from '@hookform/resolvers/zod';
import {
  CalendarDays,
  FileText,
  Globe2,
  Hash,
  Package,
  Truck,
  User2,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

export const shipmentStatusOptions = [
  'Ordered',
  'In Production',
  'In Transit',
  'Delivered',
];

export const shipmentPaymentOptions = ['Paid', 'Pending'];

const shipmentSchema = z.object({
  productName: z.string().trim().min(2, 'Product name is required').max(120),
  supplier: z.string().trim().min(2, 'Supplier name is required').max(120),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  countryDestination: z.string().trim().min(2, 'Country destination is required').max(80),
  shipmentStatus: z.enum(shipmentStatusOptions),
  trackingNumber: z.string().trim().max(120).optional(),
  paymentStatus: z.enum(shipmentPaymentOptions),
  expectedDeliveryDate: z.string().min(1, 'Expected delivery date is required'),
  notes: z.string().trim().max(500, 'Notes cannot exceed 500 characters').optional(),
});

const emptyValues = {
  productName: '',
  supplier: '',
  quantity: 1,
  countryDestination: '',
  shipmentStatus: 'Ordered',
  trackingNumber: '',
  paymentStatus: 'Pending',
  expectedDeliveryDate: new Date().toISOString().slice(0, 10),
  notes: '',
};

export default function ShipmentModal({
  open,
  isDark,
  mode,
  initialValues,
  onClose,
  onSave,
  submitError,
  productSuggestions,
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(shipmentSchema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    if (initialValues) {
      reset({
        ...initialValues,
        expectedDeliveryDate: initialValues.expectedDeliveryDate
          ? new Date(initialValues.expectedDeliveryDate).toISOString().slice(0, 10)
          : emptyValues.expectedDeliveryDate,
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
        className={`max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border p-5 ${
          isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-300 bg-white text-slate-900'
        }`}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">
              {mode === 'edit' ? 'Edit Shipment' : 'Add New Shipment'}
            </h3>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Track supplier pipeline, shipment movement, and expected stock arrival.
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
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Product Name</label>
              <div className="relative">
                <Package className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input
                  className={`${fieldClass} pl-10`}
                  list="shipment-product-names"
                  placeholder="Select or type product"
                  {...register('productName')}
                />
                <datalist id="shipment-product-names">
                  {productSuggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>
              {errors.productName ? <p className="mt-1 text-xs text-rose-500">{errors.productName.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Supplier Name</label>
              <div className="relative">
                <User2 className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input className={`${fieldClass} pl-10`} placeholder="Shenzhen Source Co." {...register('supplier')} />
              </div>
              {errors.supplier ? <p className="mt-1 text-xs text-rose-500">{errors.supplier.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Quantity</label>
              <div className="relative">
                <Hash className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input type="number" min="1" className={`${fieldClass} pl-10`} {...register('quantity')} />
              </div>
              {errors.quantity ? <p className="mt-1 text-xs text-rose-500">{errors.quantity.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Country Destination</label>
              <div className="relative">
                <Globe2 className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input className={`${fieldClass} pl-10`} placeholder="United States" {...register('countryDestination')} />
              </div>
              {errors.countryDestination ? <p className="mt-1 text-xs text-rose-500">{errors.countryDestination.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Shipment Status</label>
              <select className={fieldClass} {...register('shipmentStatus')}>
                {shipmentStatusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {errors.shipmentStatus ? <p className="mt-1 text-xs text-rose-500">{errors.shipmentStatus.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Payment Status</label>
              <select className={fieldClass} {...register('paymentStatus')}>
                {shipmentPaymentOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {errors.paymentStatus ? <p className="mt-1 text-xs text-rose-500">{errors.paymentStatus.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Tracking Number</label>
              <div className="relative">
                <Truck className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input className={`${fieldClass} pl-10`} placeholder="YT123456789CN" {...register('trackingNumber')} />
              </div>
              {errors.trackingNumber ? <p className="mt-1 text-xs text-rose-500">{errors.trackingNumber.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Expected Delivery Date</label>
              <div className="relative">
                <CalendarDays className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <input type="date" className={`${fieldClass} pl-10`} {...register('expectedDeliveryDate')} />
              </div>
              {errors.expectedDeliveryDate ? <p className="mt-1 text-xs text-rose-500">{errors.expectedDeliveryDate.message}</p> : null}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Notes (Optional)</label>
              <div className="relative">
                <FileText className={`pointer-events-none absolute left-3 top-3.5 h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <textarea
                  rows={4}
                  className={`${fieldClass} pl-10`}
                  placeholder="Additional supplier or shipping details"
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
              {isSubmitting ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Add Shipment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}