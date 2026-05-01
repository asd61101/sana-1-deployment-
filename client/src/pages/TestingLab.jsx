import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import useAppConfig from '../hooks/useAppConfig';
import useAppTheme from '../hooks/useAppTheme';
import { buildDateFilters } from '../lib/dateRange';
import Navbar from '../components/layout/Navbar';
import TestingProductModal from '../components/testing/TestingProductModal';
import {
  createTestingLabRequest,
  deleteTestingLabRequest,
  getProductsRequest,
  getTestingLabRequest,
  updateTestingLabRequest,
} from '../services/products';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value || 0);

const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value || 0);
const formatPercent = (value) => `${Number(value || 0).toFixed(2)}%`;

const getStatusBadgeClass = (status, isDark) => {
  if (status === 'Winner') {
    return isDark ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-600/40' : 'bg-emerald-100 text-emerald-700 ring-emerald-200';
  }

  if (status === 'Loser') {
    return isDark ? 'bg-rose-500/15 text-rose-300 ring-rose-600/40' : 'bg-rose-100 text-rose-700 ring-rose-200';
  }

  return isDark ? 'bg-amber-500/15 text-amber-300 ring-amber-600/40' : 'bg-amber-100 text-amber-700 ring-amber-200';
};

const getStockAlertMeta = (remainingStock) => {
  if (remainingStock <= 10) {
    return {
      label: 'Critical',
      badgeClass: 'bg-rose-600 text-white',
    };
  }

  if (remainingStock <= 20) {
    return {
      label: 'Low Stock',
      badgeClass: 'bg-rose-500/90 text-white',
    };
  }

  return null;
};

const mapTestingApiRow = (row) => ({
  id: row._id,
  productName: row.productName,
  country: row.country,
  totalAdSpend: Number(row.totalAdSpend) || 0,
  totalLeads: Number(row.totalLeads) || 0,
  totalOrders: Number(row.totalOrders) || 0,
  totalDeliveredUnits: Number(row.totalDeliveredUnits) || 0,
  initialStock: Number(row.initialStock) || 0,
  status: row.status,
  testedAt: row.testedAt ? new Date(row.testedAt).toISOString().slice(0, 10) : '',
  remainingStock: Number(row.remainingStock) || 0,
  costPerDelivered: Number(row.costPerDelivered) || 0,
  conversionRate: Number(row.conversionRate) || 0,
});

const computeSummary = (rows) => {
  const totalTestingProducts = rows.length;
  const totalTestingSpend = rows.reduce((sum, item) => sum + item.totalAdSpend, 0);
  const winnersCount = rows.filter((item) => item.status === 'Winner').length;
  const losersCount = rows.filter((item) => item.status === 'Loser').length;
  const winRate = totalTestingProducts > 0 ? (winnersCount / totalTestingProducts) * 100 : 0;

  return {
    totalTestingProducts,
    totalTestingSpend,
    winnersCount,
    losersCount,
    winRate,
  };
};

export default function TestingLab() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppTheme();
  const { config: appConfig } = useAppConfig();
  const [products, setProducts] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateRange, setDateRange] = useState('This Month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [modalState, setModalState] = useState({ open: false, mode: 'add', product: null });
  const [submitError, setSubmitError] = useState('');
  const isDark = theme === 'dark';
  const dateRangeOptions = appConfig?.datePresets || [];
  const statusFilterOptions = appConfig?.modules?.testing?.statusOptions || [];

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  };

  const pageSize = 6;

  const loadTestingLab = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');

    try {
      const dateFilters = buildDateFilters(dateRange, fromDate, toDate);
      const filters = {
        status: statusFilter === 'All' ? '' : statusFilter,
        search: searchTerm,
        ...dateFilters,
      };

      const response = await getTestingLabRequest(filters);
      const mappedRows = (response?.data || []).map(mapTestingApiRow);
      setProducts(mappedRows);
    } catch (error) {
      setFetchError(error instanceof Error ? error.message : 'Unable to fetch testing lab records.');
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, fromDate, searchTerm, statusFilter, toDate]);

  const loadSuggestions = useCallback(async () => {
    try {
      const response = await getProductsRequest();
      const names = (response?.data || [])
        .map((item) => item.productName)
        .filter(Boolean);

      setSuggestions([...new Set(names)]);
    } catch {
      setSuggestions([]);
    }
  }, []);

  useEffect(() => {
    loadTestingLab();
  }, [loadTestingLab]);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  const summary = useMemo(() => computeSummary(products), [products]);

  const totalPages = Math.max(1, Math.ceil(products.length / pageSize));

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return products.slice(start, start + pageSize);
  }, [products, currentPage]);

  const openAddModal = () => {
    setSubmitError('');
    setModalState({ open: true, mode: 'add', product: null });
  };

  const openEditModal = (product) => {
    setSubmitError('');
    setModalState({ open: true, mode: 'edit', product });
  };

  const closeModal = () => {
    setSubmitError('');
    setModalState({ open: false, mode: 'add', product: null });
  };

  const handleSave = async (payload) => {
    setSubmitError('');

    const requestPayload = {
      productName: payload.productName,
      country: payload.country,
      totalAdSpend: payload.totalAdSpend,
      totalLeads: payload.totalLeads,
      totalOrders: payload.totalOrders,
      totalDeliveredUnits: payload.totalDeliveredUnits,
      initialStock: payload.initialStock,
      status: payload.status,
      testedAt: payload.testedAt,
    };

    try {
      if (modalState.mode === 'edit' && payload.id) {
        const response = await updateTestingLabRequest(payload.id, requestPayload);
        window.alert(response.message || 'Testing record updated successfully.');
      } else {
        const response = await createTestingLabRequest(requestPayload);
        window.alert(response.message || 'Testing record created successfully.');
      }

      await loadTestingLab();
      await loadSuggestions();
      setCurrentPage(1);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to save testing record right now. Please try again.';
      setSubmitError(message);
      throw error;
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm('Delete this testing record?');

    if (!confirmed) {
      return;
    }

    try {
      const response = await deleteTestingLabRequest(id);
      window.alert(response.message || 'Testing record deleted successfully.');
      await loadTestingLab();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to delete testing record.');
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
                <h2 className="text-lg font-semibold md:text-xl">Testing Lab</h2>
                <p className={`text-xs md:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Track product testing results, winners, losers, and ad spend
                </p>
              </div>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                <Plus className="h-4 w-4" /> Add Testing Product
              </button>
            </section>

            <section className="grid grid-cols-1 gap-3 md:grid-cols-5">
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Testing Products</p>
                <p className="text-2xl font-bold">{formatNumber(summary.totalTestingProducts)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Testing Spend</p>
                <p className="text-2xl font-bold text-cyan-400">{formatCurrency(summary.totalTestingSpend)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-emerald-900/60 bg-emerald-950/20' : 'border-emerald-200 bg-emerald-50'}`}>
                <p className={`text-xs ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>Winners Count</p>
                <p className="inline-flex items-center gap-2 text-2xl font-bold text-emerald-500">
                  <Trophy className="h-5 w-5" /> {formatNumber(summary.winnersCount)}
                </p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-rose-900/60 bg-rose-950/20' : 'border-rose-200 bg-rose-50'}`}>
                <p className={`text-xs ${isDark ? 'text-rose-300' : 'text-rose-700'}`}>Losers Count</p>
                <p className="inline-flex items-center gap-2 text-2xl font-bold text-rose-500">
                  <XCircle className="h-5 w-5" /> {formatNumber(summary.losersCount)}
                </p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-amber-900/60 bg-amber-950/20' : 'border-amber-200 bg-amber-50'}`}>
                <p className={`text-xs ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>Win Rate (%)</p>
                <p className="text-2xl font-bold text-amber-500">{formatPercent(summary.winRate)}</p>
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
                    placeholder="Search by product name"
                    className={`w-full bg-transparent text-sm outline-none ${isDark ? 'placeholder:text-slate-500' : 'placeholder:text-slate-400'}`}
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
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
                  Loading testing lab records...
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-800/30">
                  <div className="overflow-x-auto">
                    <table className="min-w-350 text-sm">
                      <thead className={isDark ? 'bg-slate-950 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                        <tr>
                          <th className="px-3 py-3 text-left font-semibold">Product Name</th>
                          <th className="px-3 py-3 text-left font-semibold">Country / Market</th>
                          <th className="px-3 py-3 text-left font-semibold">Total Ad Spend (USD)</th>
                          <th className="px-3 py-3 text-left font-semibold">Total Leads</th>
                          <th className="px-3 py-3 text-left font-semibold">Total Orders</th>
                          <th className="px-3 py-3 text-left font-semibold">Total Delivered Units</th>
                          <th className="px-3 py-3 text-left font-semibold">Status</th>
                          <th className="px-3 py-3 text-left font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedProducts.length === 0 ? (
                          <tr>
                            <td colSpan={8} className={`px-3 py-10 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              No testing records found.
                            </td>
                          </tr>
                        ) : (
                          paginatedProducts.map((item) => {
                            const stockAlertMeta = getStockAlertMeta(item.remainingStock);
                            const lowStock = Boolean(stockAlertMeta);

                            return (
                              <tr
                                key={item.id}
                                className={`border-t transition ${
                                  isDark
                                    ? `border-slate-800 hover:bg-slate-900/60 ${lowStock ? 'bg-rose-950/30' : ''}`
                                    : `border-slate-200 hover:bg-slate-50 ${lowStock ? 'bg-rose-100/70' : ''}`
                                }`}
                              >
                                <td className="px-3 py-2 font-medium">{item.productName}</td>
                                <td className="px-3 py-2">{item.country}</td>
                                <td className="px-3 py-2">{formatCurrency(item.totalAdSpend)}</td>
                                <td className="px-3 py-2">{formatNumber(item.totalLeads)}</td>
                                <td className="px-3 py-2">{formatNumber(item.totalOrders)}</td>
                                <td className={`px-3 py-2 ${lowStock ? 'text-rose-500 font-semibold' : ''}`}>
                                  <span className="inline-flex items-center gap-1">
                                    {formatNumber(item.totalDeliveredUnits)}
                                    {lowStock ? <TriangleAlert className="h-3.5 w-3.5" /> : null}
                                  </span>
                                  {stockAlertMeta ? (
                                    <span
                                      className={`ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${stockAlertMeta.badgeClass}`}
                                    >
                                      {stockAlertMeta.label}
                                    </span>
                                  ) : null}
                                </td>
                                <td className="px-3 py-2">
                                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(item.status, isDark)}`}>
                                    {item.status}
                                  </span>
                                </td>
                                <td className="px-3 py-2">
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(item)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-violet-500/10 px-2 py-1 text-xs font-semibold text-violet-400"
                                    >
                                      <Pencil className="h-3.5 w-3.5" /> Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(item.id)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 px-2 py-1 text-xs font-semibold text-rose-500"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" /> Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(item)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/10 px-2 py-1 text-xs font-semibold text-cyan-400"
                                    >
                                      <Eye className="h-3.5 w-3.5" /> View Details
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between">
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Showing {products.length === 0 ? 0 : formatNumber((currentPage - 1) * pageSize + 1)}-
                  {formatNumber(Math.min(currentPage * pageSize, products.length))} of {formatNumber(products.length)} testing products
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

      <TestingProductModal
        open={modalState.open}
        mode={modalState.mode}
        initialValues={modalState.product}
        onClose={closeModal}
        onSave={handleSave}
        submitError={submitError}
        productSuggestions={suggestions}
        isDark={isDark}
      />
    </div>
  );
}
