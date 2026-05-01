import { zodResolver } from '@hookform/resolvers/zod';
import { Calculator, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  country: z.string().trim().min(2, 'Country / Market is required'),
  status: z.enum(['Active', 'Testing', 'Paused']),
  sellingPrice: z.coerce.number().min(0),
  costPerUnit: z.coerce.number().min(0),
  totalLeads: z.coerce.number().int().min(0),
  totalOrders: z.coerce.number().int().min(0),
  totalDeliveredUnits: z.coerce.number().int().min(0),
  totalConfirms: z.coerce.number().int().min(0),
  totalAdSpend: z.coerce.number().min(0),
  adSpendTikTok: z.coerce.number().min(0),
  adSpendFacebook: z.coerce.number().min(0),
  adSpendGoogle: z.coerce.number().min(0),
  totalRemittance: z.coerce.number().min(0),
  initialStock: z.coerce.number().int().min(0),
});

const emptyValues = {
  name: '',
  country: '',
  status: 'Active',
  sellingPrice: 0,
  costPerUnit: 0,
  totalLeads: 0,
  totalOrders: 0,
  totalDeliveredUnits: 0,
  totalConfirms: 0,
  totalAdSpend: 0,
  adSpendTikTok: 0,
  adSpendFacebook: 0,
  adSpendGoogle: 0,
  totalRemittance: 0,
  initialStock: 0,
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value || 0);

const formatPercent = (value) => `${Number(value || 0).toFixed(2)}%`;

export default function ProductModal({ open, isDark, mode, initialValues, onClose, onSave, submitError = '' }) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    if (initialValues) {
      reset({ ...initialValues });
      return;
    }

    reset(emptyValues);
  }, [open, initialValues, reset]);

  const values = watch();

  const preview = useMemo(() => {
    const delivered = Number(values.totalDeliveredUnits) || 0;
    const directAdSpend = Number(values.totalAdSpend) || 0;
    const channelAdSpend =
      (Number(values.adSpendTikTok) || 0) +
      (Number(values.adSpendFacebook) || 0) +
      (Number(values.adSpendGoogle) || 0);
    const adSpend = channelAdSpend > 0 ? channelAdSpend : directAdSpend;
    const orders = Number(values.totalOrders) || 0;
    const sellingPrice = Number(values.sellingPrice) || 0;
    const costPerUnit = Number(values.costPerUnit) || 0;
    const initialStock = Number(values.initialStock) || 0;

    return {
      costPerDelivered: delivered > 0 ? adSpend / delivered : 0,
      remainingStock: initialStock - delivered,
      profitMargin: sellingPrice > 0 ? ((sellingPrice - costPerUnit) / sellingPrice) * 100 : 0,
      deliveryRate: orders > 0 ? (delivered / orders) * 100 : 0,
      channelAdSpend,
    };
  }, [values]);

  const onSubmit = async (formValues) => {
    try {
      await onSave({
        ...formValues,
        id: initialValues?.id,
      });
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
            <h3 className="text-lg font-semibold">{mode === 'edit' ? 'Edit Product' : 'Add New Product'}</h3>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Update product metrics and stock details with real-time KPI previews.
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

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
          {submitError ? (
            <div
              className={`lg:col-span-2 rounded-xl border px-3 py-2.5 text-sm ${
                isDark ? 'border-rose-900/60 bg-rose-950/40 text-rose-300' : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {submitError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Product Name</label>
              <input className={fieldClass} {...register('name')} placeholder="AeroBlend Pro Bottle" />
              {errors.name ? <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Country / Market</label>
              <input className={fieldClass} {...register('country')} placeholder="United States" />
              {errors.country ? <p className="mt-1 text-xs text-rose-500">{errors.country.message}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Category</label>
              <select className={fieldClass} {...register('status')}>
                <option value="Active">Active (In Stock)</option>
                <option value="Testing">Testing Lab</option>
                <option value="Paused">Out of Stock / Paused</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Selling Price (USD)</label>
              <input type="number" step="0.01" min="0" className={fieldClass} {...register('sellingPrice')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Cost per Unit (USD)</label>
              <input type="number" step="0.01" min="0" className={fieldClass} {...register('costPerUnit')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Total Leads</label>
              <input type="number" min="0" className={fieldClass} {...register('totalLeads')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Total Orders</label>
              <input type="number" min="0" className={fieldClass} {...register('totalOrders')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Total Delivered Units</label>
              <input type="number" min="0" className={fieldClass} {...register('totalDeliveredUnits')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Total Confirms</label>
              <input type="number" min="0" className={fieldClass} {...register('totalConfirms')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Total Ad Spend (USD)</label>
              <input type="number" step="0.01" min="0" className={fieldClass} {...register('totalAdSpend')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">TikTok Ad Spend (USD)</label>
              <input type="number" step="0.01" min="0" className={fieldClass} {...register('adSpendTikTok')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Facebook Ad Spend (USD)</label>
              <input type="number" step="0.01" min="0" className={fieldClass} {...register('adSpendFacebook')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Google Ads Spend (USD)</label>
              <input type="number" step="0.01" min="0" className={fieldClass} {...register('adSpendGoogle')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Total Remittance (USD)</label>
              <input type="number" step="0.01" min="0" className={fieldClass} {...register('totalRemittance')} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide">Initial Stock Quantity</label>
              <input type="number" min="0" className={fieldClass} {...register('initialStock')} />
            </div>
          </div>

          <div>
            <div className={`rounded-2xl border p-4 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'}`}>
              <div className="mb-3 flex items-center gap-2">
                <Calculator className="h-4 w-4 text-violet-500" />
                <h4 className="text-sm font-semibold">Live KPI Preview</h4>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Cost per Delivered</span>
                  <span className="font-semibold">{formatCurrency(preview.costPerDelivered)}</span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Channel Ad Spend</span>
                  <span className="font-semibold">{formatCurrency(preview.channelAdSpend)}</span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Remaining Stock</span>
                  <span className={`font-semibold ${preview.remainingStock <= 20 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {preview.remainingStock}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Profit Margin</span>
                  <span className={`font-semibold ${preview.profitMargin >= 20 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {formatPercent(preview.profitMargin)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Delivery Rate</span>
                  <span className={`font-semibold ${preview.deliveryRate >= 80 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {formatPercent(preview.deliveryRate)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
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
                {isSubmitting ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Add Product'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
