import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import useAppConfig from '../hooks/useAppConfig';
import useAppTheme from '../hooks/useAppTheme';
import { buildDateFilters } from '../lib/dateRange';
import ExpenseModal, { expenseCategories } from '../components/expenses/ExpenseModal';
import Navbar from '../components/layout/Navbar';
import {
  createExpenseRequest,
  deleteExpenseRequest,
  getExpensesRequest,
  updateExpenseRequest,
} from '../services/products';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value || 0);

const formatDate = (value) =>
  new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(new Date(value));

const mapExpense = (expense) => ({
  id: expense._id,
  date: expense.date,
  category: expense.category,
  amount: Number(expense.amount) || 0,
  notes: expense.notes || '',
});

const getCategoryBadgeClass = (category, isDark) => {
  const categoryMap = {
    'Salaries & Wages': isDark
      ? 'bg-indigo-500/15 text-indigo-300 ring-indigo-600/40'
      : 'bg-indigo-100 text-indigo-700 ring-indigo-200',
    'Logistics & Shipping': isDark
      ? 'bg-cyan-500/15 text-cyan-300 ring-cyan-600/40'
      : 'bg-cyan-100 text-cyan-700 ring-cyan-200',
    'Marketing Tools': isDark
      ? 'bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-600/40'
      : 'bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-200',
    'Software & Subscriptions': isDark
      ? 'bg-violet-500/15 text-violet-300 ring-violet-600/40'
      : 'bg-violet-100 text-violet-700 ring-violet-200',
    'Office Rent': isDark
      ? 'bg-amber-500/15 text-amber-300 ring-amber-600/40'
      : 'bg-amber-100 text-amber-700 ring-amber-200',
    Utilities: isDark
      ? 'bg-blue-500/15 text-blue-300 ring-blue-600/40'
      : 'bg-blue-100 text-blue-700 ring-blue-200',
    Travel: isDark
      ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-600/40'
      : 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  };

  return (
    categoryMap[category] ||
    (isDark
      ? 'bg-slate-500/15 text-slate-300 ring-slate-600/40'
      : 'bg-slate-100 text-slate-700 ring-slate-200')
  );
};

export default function Expenses() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppTheme();
  const { config: appConfig } = useAppConfig();
  const [dateRange, setDateRange] = useState('This Month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [searchTerm, setSearchTerm] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [allExpenses, setAllExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [modalState, setModalState] = useState({ open: false, mode: 'add', expense: null });
  const [submitError, setSubmitError] = useState('');
  const isDark = theme === 'dark';
  const dateRangeOptions = appConfig?.datePresets || [];
  const expenseCategories = appConfig?.modules?.expenses?.categoryOptions || [];

  const pageSize = 8;

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  };

  const notifyExpenseChanged = () => {
    localStorage.setItem('expenses-updated-at', String(Date.now()));
    window.dispatchEvent(new Event('expenses:updated'));
  };

  const loadExpenses = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');

    try {
      const dateFilters = buildDateFilters(dateRange, fromDate, toDate);
      const filters = {
        category: categoryFilter === 'All Categories' ? '' : categoryFilter,
        search: searchTerm,
        ...dateFilters,
      };

      const [filteredResponse, allResponse] = await Promise.all([
        getExpensesRequest(filters),
        getExpensesRequest(),
      ]);

      setExpenses((filteredResponse?.data || []).map(mapExpense));
      setAllExpenses((allResponse?.data || []).map(mapExpense));
    } catch (error) {
      setFetchError(error instanceof Error ? error.message : 'Unable to fetch expenses right now.');
      setExpenses([]);
      setAllExpenses([]);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, fromDate, toDate, categoryFilter, searchTerm]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const summary = useMemo(() => {
    const totalThisMonth = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalAllTime = allExpenses.reduce((sum, expense) => sum + expense.amount, 0);

    const monthlyTotals = allExpenses.reduce((accumulator, expense) => {
      const date = new Date(expense.date);
      const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
      accumulator[key] = (accumulator[key] || 0) + expense.amount;
      return accumulator;
    }, {});

    const monthCount = Math.max(1, Object.keys(monthlyTotals).length);
    const averageMonthlyExpense = totalAllTime / monthCount;

    return {
      totalThisMonth,
      totalAllTime,
      averageMonthlyExpense,
      numberOfExpenses: allExpenses.length,
    };
  }, [expenses, allExpenses]);

  const totalPages = Math.max(1, Math.ceil(expenses.length / pageSize));

  const paginatedExpenses = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return expenses.slice(start, start + pageSize);
  }, [expenses, currentPage]);

  const openAddModal = () => {
    setSubmitError('');
    setModalState({ open: true, mode: 'add', expense: null });
  };

  const openEditModal = (expense) => {
    setSubmitError('');
    setModalState({ open: true, mode: 'edit', expense });
  };

  const closeModal = () => {
    setSubmitError('');
    setModalState({ open: false, mode: 'add', expense: null });
  };

  const handleSaveExpense = async (payload) => {
    setSubmitError('');

    const requestPayload = {
      date: payload.date,
      category: payload.category,
      amount: payload.amount,
      notes: payload.notes,
    };

    try {
      if (modalState.mode === 'edit' && payload.id) {
        const response = await updateExpenseRequest(payload.id, requestPayload);
        window.alert(response.message || 'Expense updated successfully.');
      } else {
        const response = await createExpenseRequest(requestPayload);
        window.alert(response.message || 'Expense created successfully.');
      }

      notifyExpenseChanged();
      await loadExpenses();
      setCurrentPage(1);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save expense. Please try again.';
      setSubmitError(message);
      throw error;
    }
  };

  const handleDeleteExpense = async (id) => {
    const confirmed = window.confirm('Delete this expense?');

    if (!confirmed) {
      return;
    }

    try {
      const response = await deleteExpenseRequest(id);
      window.alert(response.message || 'Expense deleted successfully.');
      notifyExpenseChanged();
      await loadExpenses();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to delete expense.');
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark
          ? 'bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-slate-100'
          : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="mx-auto flex min-h-screen max-w-480">
        <AdminSidebar isDark={isDark} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar
            isDark={isDark}
            userName="Youssef Aboukir"
            onToggleTheme={toggleTheme}
            onLogout={handleLogout}
          />

          <main className="space-y-5 px-4 py-5 md:px-6 md:py-6">
            <section className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold md:text-xl">Expenses Management</h2>
                <p className={`text-xs md:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Track all business and operational expenses
                </p>
              </div>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                <Plus className="h-4 w-4" /> Add Expense
              </button>
            </section>

            <section className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Expenses (This Month)</p>
                <p className="text-2xl font-bold text-rose-500">{formatCurrency(summary.totalThisMonth)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Expenses (All Time)</p>
                <p className="text-2xl font-bold text-rose-500">{formatCurrency(summary.totalAllTime)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Average Monthly Expense</p>
                <p className="text-2xl font-bold">{formatCurrency(summary.averageMonthlyExpense)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Number of Expenses</p>
                <p className="text-2xl font-bold">{summary.numberOfExpenses}</p>
              </div>
            </section>

            <section className={`rounded-2xl border p-4 ${isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white'}`}>
              {fetchError ? (
                <div className={`mb-4 rounded-xl border px-3 py-2 text-sm ${isDark ? 'border-rose-900/60 bg-rose-950/40 text-rose-300' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
                  {fetchError}
                </div>
              ) : null}

              <div className="mb-4 flex flex-wrap items-center gap-2">
                <div
                  className={`flex min-w-60 flex-1 items-center gap-2 rounded-xl border px-3 py-2 ${
                    isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-300 bg-white'
                  }`}
                >
                  <Search className={`h-4 w-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                  <input
                    value={searchTerm}
                    onChange={(event) => {
                      setSearchTerm(event.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search by description or notes"
                    className={`w-full bg-transparent text-sm outline-none ${isDark ? 'placeholder:text-slate-500' : 'placeholder:text-slate-400'}`}
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  <option>All Categories</option>
                  {expenseCategories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>

                <div
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                    isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  <CalendarRange className="h-4 w-4" />
                  <select
                    value={dateRange}
                    onChange={(event) => {
                      setDateRange(event.target.value);
                      setCurrentPage(1);
                    }}
                    className={`bg-transparent outline-none ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
                  >
                    {dateRangeOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                {dateRange === 'Custom' ? (
                  <>
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(event) => setFromDate(event.target.value)}
                      className={`rounded-xl border px-3 py-2 text-sm ${
                        isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                      }`}
                    />
                    <input
                      type="date"
                      value={toDate}
                      onChange={(event) => setToDate(event.target.value)}
                      className={`rounded-xl border px-3 py-2 text-sm ${
                        isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                      }`}
                    />
                  </>
                ) : null}
              </div>

              {isLoading ? (
                <div className={`rounded-xl border px-4 py-6 text-center text-sm ${isDark ? 'border-slate-800 bg-slate-900 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                  Loading expenses...
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-800/30">
                  <div className="overflow-x-auto">
                    <table className="min-w-275 text-sm">
                      <thead className={isDark ? 'bg-slate-950 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                        <tr>
                          <th className="px-3 py-3 text-left font-semibold">Date</th>
                          <th className="px-3 py-3 text-left font-semibold">Expense Category</th>
                          <th className="px-3 py-3 text-left font-semibold">Description / Notes</th>
                          <th className="px-3 py-3 text-right font-semibold">Amount (USD)</th>
                          <th className="px-3 py-3 text-left font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedExpenses.length === 0 ? (
                          <tr>
                            <td colSpan={5} className={`px-3 py-10 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              No expenses found.
                            </td>
                          </tr>
                        ) : (
                          paginatedExpenses.map((expense) => (
                            <tr
                              key={expense.id}
                              className={`border-t transition ${isDark ? 'border-slate-800 hover:bg-slate-900/60' : 'border-slate-200 hover:bg-slate-50'}`}
                            >
                              <td className="px-3 py-2 whitespace-nowrap">{formatDate(expense.date)}</td>
                              <td className="px-3 py-2">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getCategoryBadgeClass(
                                    expense.category,
                                    isDark,
                                  )}`}
                                >
                                  {expense.category}
                                </span>
                              </td>
                              <td className="px-3 py-2">{expense.notes || '—'}</td>
                              <td className="px-3 py-2 text-right font-bold text-rose-500">{formatCurrency(expense.amount)}</td>
                              <td className="px-3 py-2">
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(expense)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-violet-500/10 px-2 py-1 text-xs font-semibold text-violet-400"
                                  >
                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteExpense(expense.id)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 px-2 py-1 text-xs font-semibold text-rose-500"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between">
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Showing {expenses.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}-
                  {Math.min(currentPage * pageSize, expenses.length)} of {expenses.length} expenses
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                    className={`rounded-lg border p-2 transition disabled:opacity-40 ${
                      isDark ? 'border-slate-700 bg-slate-900 hover:bg-slate-800' : 'border-slate-300 bg-white hover:bg-slate-100'
                    }`}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Page {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    disabled={currentPage === totalPages}
                    className={`rounded-lg border p-2 transition disabled:opacity-40 ${
                      isDark ? 'border-slate-700 bg-slate-900 hover:bg-slate-800' : 'border-slate-300 bg-white hover:bg-slate-100'
                    }`}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>

      <ExpenseModal
        open={modalState.open}
        mode={modalState.mode}
        initialValues={modalState.expense}
        onClose={closeModal}
        onSave={handleSaveExpense}
        submitError={submitError}
        isDark={isDark}
      />
    </div>
  );
}
