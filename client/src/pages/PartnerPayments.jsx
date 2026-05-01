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
import Navbar from '../components/layout/Navbar';
import PartnerPaymentModal from '../components/partnerPayments/PartnerPaymentModal';
import {
  createPartnerPaymentRequest,
  deletePartnerPaymentRequest,
  getPartnerPaymentsRequest,
  updatePartnerPaymentRequest,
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

const mapPayment = (payment) => ({
  id: payment._id,
  partnerName: payment.partnerName,
  amount: Number(payment.amount) || 0,
  reason: payment.reason || '',
  paymentDate: payment.paymentDate,
  status: payment.status,
});

const getStatusBadgeClass = (status, isDark) => {
  if (status === 'Paid') {
    return isDark
      ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-600/40'
      : 'bg-emerald-100 text-emerald-700 ring-emerald-200';
  }

  return isDark
    ? 'bg-amber-500/15 text-amber-300 ring-amber-600/40'
    : 'bg-amber-100 text-amber-700 ring-amber-200';
};

export default function PartnerPayments() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppTheme();
  const { config: appConfig } = useAppConfig();
  const [dateRange, setDateRange] = useState('This Month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [payments, setPayments] = useState([]);
  const [allPayments, setAllPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [modalState, setModalState] = useState({ open: false, mode: 'add', payment: null });
  const [submitError, setSubmitError] = useState('');
  const isDark = theme === 'dark';
  const dateRangeOptions = appConfig?.datePresets || [];
  const statusFilterOptions = appConfig?.modules?.shipments?.paymentStatusOptions || [];

  const pageSize = 8;

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  };

  const notifyPartnerPaymentsChanged = () => {
    localStorage.setItem('partner-payments-updated-at', String(Date.now()));
    window.dispatchEvent(new Event('partner-payments:updated'));
  };

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');

    try {
      const dateFilters = buildDateFilters(dateRange, fromDate, toDate);
      const filters = {
        status: statusFilter === 'All' ? '' : statusFilter,
        search: searchTerm,
        ...dateFilters,
      };

      const [filteredResponse, allResponse] = await Promise.all([
        getPartnerPaymentsRequest(filters),
        getPartnerPaymentsRequest(),
      ]);

      setPayments((filteredResponse?.data || []).map(mapPayment));
      setAllPayments((allResponse?.data || []).map(mapPayment));
    } catch (error) {
      setFetchError(
        error instanceof Error ? error.message : 'Unable to fetch partner payments right now.',
      );
      setPayments([]);
      setAllPayments([]);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, fromDate, toDate, statusFilter, searchTerm]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const summary = useMemo(() => {
    const today = new Date();

    const totalPaidThisMonth = allPayments
      .filter((payment) => {
        const paymentDate = new Date(payment.paymentDate);
        return (
          payment.status === 'Paid' &&
          paymentDate.getMonth() === today.getMonth() &&
          paymentDate.getFullYear() === today.getFullYear()
        );
      })
      .reduce((sum, payment) => sum + payment.amount, 0);

    const totalPendingPayments = allPayments
      .filter((payment) => payment.status === 'Pending')
      .reduce((sum, payment) => sum + payment.amount, 0);

    const totalPartnerPaymentAmount = allPayments.reduce(
      (sum, payment) => sum + payment.amount,
      0,
    );

    return {
      totalPaidThisMonth,
      totalPendingPayments,
      totalPartnerPaymentAmount,
      totalTransactions: allPayments.length,
    };
  }, [allPayments]);

  const totalPages = Math.max(1, Math.ceil(payments.length / pageSize));

  const paginatedPayments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return payments.slice(start, start + pageSize);
  }, [payments, currentPage]);

  const openAddModal = () => {
    setSubmitError('');
    setModalState({ open: true, mode: 'add', payment: null });
  };

  const openEditModal = (payment) => {
    setSubmitError('');
    setModalState({ open: true, mode: 'edit', payment });
  };

  const closeModal = () => {
    setSubmitError('');
    setModalState({ open: false, mode: 'add', payment: null });
  };

  const handleSavePayment = async (payload) => {
    setSubmitError('');

    const requestPayload = {
      partnerName: payload.partnerName,
      amount: payload.amount,
      reason: payload.reason,
      paymentDate: payload.paymentDate,
      status: payload.status,
    };

    try {
      if (modalState.mode === 'edit' && payload.id) {
        const response = await updatePartnerPaymentRequest(payload.id, requestPayload);
        window.alert(response.message || 'Partner payment updated successfully.');
      } else {
        const response = await createPartnerPaymentRequest(requestPayload);
        window.alert(response.message || 'Partner payment created successfully.');
      }

      notifyPartnerPaymentsChanged();
      await loadPayments();
      setCurrentPage(1);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to save partner payment right now. Please try again.';
      setSubmitError(message);
      throw error;
    }
  };

  const handleDeletePayment = async (id) => {
    const confirmed = window.confirm('Delete this partner payment?');

    if (!confirmed) {
      return;
    }

    try {
      const response = await deletePartnerPaymentRequest(id);
      window.alert(response.message || 'Partner payment deleted successfully.');
      notifyPartnerPaymentsChanged();
      await loadPayments();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to delete partner payment.');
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
                <h2 className="text-lg font-semibold md:text-xl">Partner Payments Tracking</h2>
                <p className={`text-xs md:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Track partner payouts, pending liabilities, and payment reasons
                </p>
              </div>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                <Plus className="h-4 w-4" /> Add Partner Payment
              </button>
            </section>

            <section className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div
                className={`rounded-xl border p-3 ${
                  isDark ? 'border-emerald-900/60 bg-emerald-950/20' : 'border-emerald-200 bg-emerald-50'
                }`}
              >
                <p className={`text-xs ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  Total Paid This Month
                </p>
                <p className="text-2xl font-bold text-emerald-500">{formatCurrency(summary.totalPaidThisMonth)}</p>
              </div>
              <div
                className={`rounded-xl border p-3 ${
                  isDark ? 'border-amber-900/60 bg-amber-950/20' : 'border-amber-200 bg-amber-50'
                }`}
              >
                <p className={`text-xs ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                  Total Pending Payments
                </p>
                <p className="text-2xl font-bold text-amber-500">
                  {formatCurrency(summary.totalPendingPayments)}
                </p>
              </div>
              <div
                className={`rounded-xl border p-3 ${
                  isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'
                }`}
              >
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Total Partner Payment Amount
                </p>
                <p className="text-2xl font-bold text-rose-500">
                  {formatCurrency(summary.totalPartnerPaymentAmount)}
                </p>
              </div>
              <div
                className={`rounded-xl border p-3 ${
                  isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'
                }`}
              >
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Number of Transactions
                </p>
                <p className="text-2xl font-bold">{summary.totalTransactions}</p>
              </div>
            </section>

            <section
              className={`rounded-2xl border p-4 ${
                isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white'
              }`}
            >
              {fetchError ? (
                <div
                  className={`mb-4 rounded-xl border px-3 py-2 text-sm ${
                    isDark
                      ? 'border-rose-900/60 bg-rose-950/40 text-rose-300'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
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
                    placeholder="Search by partner name"
                    className={`w-full bg-transparent text-sm outline-none ${
                      isDark ? 'placeholder:text-slate-500' : 'placeholder:text-slate-400'
                    }`}
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    isDark
                      ? 'border-slate-700 bg-slate-900 text-slate-100'
                      : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  {statusFilterOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                <div
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                    isDark
                      ? 'border-slate-700 bg-slate-900 text-slate-100'
                      : 'border-slate-300 bg-white text-slate-800'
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
                        isDark
                          ? 'border-slate-700 bg-slate-900 text-slate-100'
                          : 'border-slate-300 bg-white text-slate-800'
                      }`}
                    />
                    <input
                      type="date"
                      value={toDate}
                      onChange={(event) => setToDate(event.target.value)}
                      className={`rounded-xl border px-3 py-2 text-sm ${
                        isDark
                          ? 'border-slate-700 bg-slate-900 text-slate-100'
                          : 'border-slate-300 bg-white text-slate-800'
                      }`}
                    />
                  </>
                ) : null}
              </div>

              {isLoading ? (
                <div
                  className={`rounded-xl border px-4 py-6 text-center text-sm ${
                    isDark
                      ? 'border-slate-800 bg-slate-900 text-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  Loading partner payments...
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-800/30">
                  <div className="overflow-x-auto">
                    <table className="min-w-275 text-sm">
                      <thead className={isDark ? 'bg-slate-950 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                        <tr>
                          <th className="px-3 py-3 text-left font-semibold">Payment Date</th>
                          <th className="px-3 py-3 text-left font-semibold">Partner Name</th>
                          <th className="px-3 py-3 text-left font-semibold">Reason / Notes</th>
                          <th className="px-3 py-3 text-left font-semibold">Status</th>
                          <th className="px-3 py-3 text-right font-semibold">Amount (USD)</th>
                          <th className="px-3 py-3 text-left font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedPayments.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className={`px-3 py-10 text-center ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              No partner payments found.
                            </td>
                          </tr>
                        ) : (
                          paginatedPayments.map((payment) => (
                            <tr
                              key={payment.id}
                              className={`border-t transition ${
                                isDark
                                  ? 'border-slate-800 hover:bg-slate-900/60'
                                  : 'border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <td className="whitespace-nowrap px-3 py-2">{formatDate(payment.paymentDate)}</td>
                              <td className="px-3 py-2 font-medium">{payment.partnerName}</td>
                              <td className="px-3 py-2">{payment.reason}</td>
                              <td className="px-3 py-2">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(
                                    payment.status,
                                    isDark,
                                  )}`}
                                >
                                  {payment.status}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-rose-500">
                                {formatCurrency(payment.amount)}
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(payment)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-violet-500/10 px-2 py-1 text-xs font-semibold text-violet-400"
                                  >
                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePayment(payment.id)}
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
                  Showing {payments.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}-
                  {Math.min(currentPage * pageSize, payments.length)} of {payments.length} partner payments
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                    className={`rounded-lg border p-2 transition disabled:opacity-40 ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 hover:bg-slate-800'
                        : 'border-slate-300 bg-white hover:bg-slate-100'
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
                      isDark
                        ? 'border-slate-700 bg-slate-900 hover:bg-slate-800'
                        : 'border-slate-300 bg-white hover:bg-slate-100'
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

      <PartnerPaymentModal
        open={modalState.open}
        mode={modalState.mode}
        initialValues={modalState.payment}
        onClose={closeModal}
        onSave={handleSavePayment}
        submitError={submitError}
        isDark={isDark}
      />
    </div>
  );
}