import { CalendarDays, CalendarRange, ChevronDown, Plus } from 'lucide-react';

const dateRangeOptions = ['This Month', 'Last 30 Days', 'Custom'];

export default function ProductHeaderBar({
  isDark,
  dateRange,
  onDateRangeChange,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onAddProduct,
}) {
  return (
    <section
      className={`sticky top-16 z-20 rounded-2xl border px-4 py-3 shadow-sm backdrop-blur md:px-5 ${
        isDark ? 'border-slate-800 bg-slate-950/90 shadow-black/20' : 'border-slate-200 bg-white/95 shadow-slate-200/60'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 xl:flex-nowrap">
        <div className="min-w-[260px]">
          <h2 className="text-xl font-semibold tracking-tight md:text-2xl">Product Management</h2>
          <p className={`text-xs md:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Manage all your products, KPIs, and stock
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 xl:w-auto">
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
              isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-300 bg-white'
            }`}
          >
            <span className={`inline-flex items-center gap-1 text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              <CalendarRange className="h-4 w-4" /> Date
            </span>

            <div className="relative">
              <select
                value={dateRange}
                onChange={(event) => onDateRangeChange(event.target.value)}
                className={`appearance-none rounded-lg border px-8 py-1.5 text-xs font-semibold outline-none ${
                  isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-300 bg-slate-50 text-slate-700'
                }`}
              >
                {dateRangeOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <ChevronDown
                className={`pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              />
            </div>
          </div>

          {dateRange === 'Custom' ? (
            <>
              <label
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                  isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                <CalendarDays className="h-4 w-4 text-violet-500" />
                <span className={`text-[11px] font-semibold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  From
                </span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(event) => onFromDateChange(event.target.value)}
                  className={`bg-transparent text-sm outline-none ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
                />
              </label>

              <label
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                  isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                <CalendarDays className="h-4 w-4 text-violet-500" />
                <span className={`text-[11px] font-semibold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  To
                </span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(event) => onToDateChange(event.target.value)}
                  className={`bg-transparent text-sm outline-none ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
                />
              </label>
            </>
          ) : null}

          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-500"
          >
            <Plus className="h-4 w-4" /> Add New Product
          </button>
        </div>
      </div>
    </section>
  );
}
