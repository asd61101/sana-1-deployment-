import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import useAppConfig from '../hooks/useAppConfig';
import useAppTheme from '../hooks/useAppTheme';
import { buildDateFilters } from '../lib/dateRange';
import Navbar from '../components/layout/Navbar';
import ShipmentModal, { shipmentPaymentOptions, shipmentStatusOptions } from '../components/shipments/ShipmentModal';
import {
  createShipmentRequest,
  deleteShipmentRequest,
  getProductsRequest,
  getShipmentsRequest,
  updateShipmentRequest,
} from '../services/products';

const formatDate = (value) =>
  new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(new Date(value));

const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value || 0);

const mapShipment = (shipment) => ({
  id: shipment._id,
  productName: shipment.productName,
  supplier: shipment.supplier,
  quantity: Number(shipment.quantity) || 0,
  countryDestination: shipment.countryDestination,
  shipmentStatus: shipment.shipmentStatus,
  trackingNumber: shipment.trackingNumber || '',
  paymentStatus: shipment.paymentStatus,
  expectedDeliveryDate: shipment.expectedDeliveryDate,
  notes: shipment.notes || '',
});

const getShipmentStatusBadgeClass = (status, isDark) => {
  if (status === 'Ordered') {
    return isDark ? 'bg-blue-500/15 text-blue-300 ring-blue-600/40' : 'bg-blue-100 text-blue-700 ring-blue-200';
  }

  if (status === 'In Production') {
    return isDark
      ? 'bg-orange-500/15 text-orange-300 ring-orange-600/40'
      : 'bg-orange-100 text-orange-700 ring-orange-200';
  }

  if (status === 'In Transit') {
    return isDark
      ? 'bg-violet-500/15 text-violet-300 ring-violet-600/40'
      : 'bg-violet-100 text-violet-700 ring-violet-200';
  }

  return isDark
    ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-600/40'
    : 'bg-emerald-100 text-emerald-700 ring-emerald-200';
};

const getPaymentStatusBadgeClass = (status, isDark) => {
  if (status === 'Paid') {
    return isDark
      ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-600/40'
      : 'bg-emerald-100 text-emerald-700 ring-emerald-200';
  }

  return isDark ? 'bg-rose-500/15 text-rose-300 ring-rose-600/40' : 'bg-rose-100 text-rose-700 ring-rose-200';
};

export default function SourcingShipping() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppTheme();
  const { config: appConfig } = useAppConfig();
  const [shipments, setShipments] = useState([]);
  const [allShipments, setAllShipments] = useState([]);
  const [productSuggestions, setProductSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [shipmentStatusFilter, setShipmentStatusFilter] = useState('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');
  const [dateRange, setDateRange] = useState('This Month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [modalState, setModalState] = useState({ open: false, mode: 'add', shipment: null });
  const [submitError, setSubmitError] = useState('');
  const isDark = theme === 'dark';
  const dateRangeOptions = appConfig?.datePresets || [];
  const shipmentFilterOptions = appConfig?.modules?.shipments?.shipmentStatusOptions || [];
  const paymentFilterOptions = appConfig?.modules?.shipments?.paymentStatusOptions || [];

  const pageSize = 8;

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  };

  const notifyShipmentsChanged = () => {
    localStorage.setItem('shipments-updated-at', String(Date.now()));
    window.dispatchEvent(new Event('shipments:updated'));
  };

  const loadProducts = useCallback(async () => {
    try {
      const response = await getProductsRequest();
      const names = (response?.data || [])
        .map((item) => item.productName)
        .filter(Boolean);

      setProductSuggestions([...new Set(names)]);
    } catch {
      setProductSuggestions([]);
    }
  }, []);

  const loadShipments = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');

    try {
      const dateFilters = buildDateFilters(dateRange, fromDate, toDate);
      const filters = {
        shipmentStatus: shipmentStatusFilter === 'All' ? '' : shipmentStatusFilter,
        paymentStatus: paymentStatusFilter === 'All' ? '' : paymentStatusFilter,
        search: searchTerm,
        ...dateFilters,
      };

      const [filteredResponse, allResponse] = await Promise.all([
        getShipmentsRequest(filters),
        getShipmentsRequest(),
      ]);

      setShipments((filteredResponse?.data || []).map(mapShipment));
      setAllShipments((allResponse?.data || []).map(mapShipment));
    } catch (error) {
      setFetchError(error instanceof Error ? error.message : 'Unable to fetch shipments right now.');
      setShipments([]);
      setAllShipments([]);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, fromDate, paymentStatusFilter, searchTerm, shipmentStatusFilter, toDate]);

  useEffect(() => {
    loadShipments();
  }, [loadShipments]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const summary = useMemo(() => {
    const today = new Date();

    const stockInTransit = allShipments
      .filter((shipment) => shipment.shipmentStatus === 'In Transit')
      .reduce((sum, shipment) => sum + shipment.quantity, 0);

    const stockExpectedThisMonth = allShipments
      .filter((shipment) => {
        const expectedDate = new Date(shipment.expectedDeliveryDate);
        return (
          expectedDate.getMonth() === today.getMonth() &&
          expectedDate.getFullYear() === today.getFullYear()
        );
      })
      .reduce((sum, shipment) => sum + shipment.quantity, 0);

    const unpaidShipments = allShipments.filter(
      (shipment) => shipment.paymentStatus === 'Pending',
    ).length;

    return {
      totalShipments: allShipments.length,
      stockInTransit,
      stockExpectedThisMonth,
      unpaidShipments,
    };
  }, [allShipments]);

  const totalPages = Math.max(1, Math.ceil(shipments.length / pageSize));

  const paginatedShipments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return shipments.slice(start, start + pageSize);
  }, [shipments, currentPage]);

  const openAddModal = () => {
    setSubmitError('');
    setModalState({ open: true, mode: 'add', shipment: null });
  };

  const openEditModal = (shipment) => {
    setSubmitError('');
    setModalState({ open: true, mode: 'edit', shipment });
  };

  const closeModal = () => {
    setSubmitError('');
    setModalState({ open: false, mode: 'add', shipment: null });
  };

  const handleSaveShipment = async (payload) => {
    setSubmitError('');

    const requestPayload = {
      productName: payload.productName,
      supplier: payload.supplier,
      quantity: payload.quantity,
      countryDestination: payload.countryDestination,
      shipmentStatus: payload.shipmentStatus,
      trackingNumber: payload.trackingNumber,
      paymentStatus: payload.paymentStatus,
      expectedDeliveryDate: payload.expectedDeliveryDate,
      notes: payload.notes,
    };

    try {
      if (modalState.mode === 'edit' && payload.id) {
        const response = await updateShipmentRequest(payload.id, requestPayload);
        window.alert(response.message || 'Shipment updated successfully.');
      } else {
        const response = await createShipmentRequest(requestPayload);
        window.alert(response.message || 'Shipment created successfully.');
      }

      notifyShipmentsChanged();
      await loadShipments();
      setCurrentPage(1);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save shipment. Please try again.';
      setSubmitError(message);
      throw error;
    }
  };

  const handleDeleteShipment = async (id) => {
    const confirmed = window.confirm('Delete this shipment record?');

    if (!confirmed) {
      return;
    }

    try {
      const response = await deleteShipmentRequest(id);
      window.alert(response.message || 'Shipment deleted successfully.');
      notifyShipmentsChanged();
      await loadShipments();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to delete shipment.');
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
                <h2 className="text-lg font-semibold md:text-xl">China Sourcing & Shipping</h2>
                <p className={`text-xs md:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Track shipments, suppliers, and incoming stock from China
                </p>
              </div>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                <Plus className="h-4 w-4" /> Add Shipment
              </button>
            </section>

            <section className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Shipments</p>
                <p className="text-2xl font-bold">{formatNumber(summary.totalShipments)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-violet-900/60 bg-violet-950/20' : 'border-violet-200 bg-violet-50'}`}>
                <p className={`text-xs ${isDark ? 'text-violet-300' : 'text-violet-700'}`}>Stock in Transit</p>
                <p className="text-2xl font-bold text-violet-500">{formatNumber(summary.stockInTransit)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-cyan-900/60 bg-cyan-950/20' : 'border-cyan-200 bg-cyan-50'}`}>
                <p className={`text-xs ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>Stock Expected This Month</p>
                <p className="text-2xl font-bold text-cyan-500">{formatNumber(summary.stockExpectedThisMonth)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${summary.unpaidShipments > 0 ? isDark ? 'border-rose-900/60 bg-rose-950/20' : 'border-rose-200 bg-rose-50' : isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${summary.unpaidShipments > 0 ? isDark ? 'text-rose-300' : 'text-rose-700' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Unpaid Shipments
                </p>
                <p className={`text-2xl font-bold ${summary.unpaidShipments > 0 ? 'text-rose-500' : ''}`}>
                  {formatNumber(summary.unpaidShipments)}
                </p>
                {summary.unpaidShipments > 0 ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-rose-500">
                    <ShieldAlert className="h-3.5 w-3.5" /> Payment pending action required
                  </p>
                ) : null}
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
                    placeholder="Search by product or supplier"
                    className={`w-full bg-transparent text-sm outline-none ${isDark ? 'placeholder:text-slate-500' : 'placeholder:text-slate-400'}`}
                  />
                </div>

                <select
                  value={shipmentStatusFilter}
                  onChange={(event) => {
                    setShipmentStatusFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  {shipmentFilterOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                <select
                  value={paymentStatusFilter}
                  onChange={(event) => {
                    setPaymentStatusFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  {paymentFilterOptions.map((option) => (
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
                  Loading shipments...
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-800/30">
                  <div className="overflow-x-auto">
                    <table className="min-w-350 text-sm">
                      <thead className={isDark ? 'bg-slate-950 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                        <tr>
                          <th className="px-3 py-3 text-left font-semibold">Product Name</th>
                          <th className="px-3 py-3 text-left font-semibold">Supplier Name</th>
                          <th className="px-3 py-3 text-right font-semibold">Quantity</th>
                          <th className="px-3 py-3 text-left font-semibold">Country Destination</th>
                          <th className="px-3 py-3 text-left font-semibold">Shipment Status</th>
                          <th className="px-3 py-3 text-left font-semibold">Tracking Number</th>
                          <th className="px-3 py-3 text-left font-semibold">Payment Status</th>
                          <th className="px-3 py-3 text-left font-semibold">Expected Delivery Date</th>
                          <th className="px-3 py-3 text-left font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedShipments.length === 0 ? (
                          <tr>
                            <td colSpan={9} className={`px-3 py-10 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              No shipments found.
                            </td>
                          </tr>
                        ) : (
                          paginatedShipments.map((shipment) => (
                            <tr
                              key={shipment.id}
                              className={`border-t transition ${isDark ? 'border-slate-800 hover:bg-slate-900/60' : 'border-slate-200 hover:bg-slate-50'}`}
                            >
                              <td className="px-3 py-2 font-medium">{shipment.productName}</td>
                              <td className="px-3 py-2">{shipment.supplier}</td>
                              <td className="px-3 py-2 text-right font-semibold">{formatNumber(shipment.quantity)}</td>
                              <td className="px-3 py-2">{shipment.countryDestination}</td>
                              <td className="px-3 py-2">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getShipmentStatusBadgeClass(
                                    shipment.shipmentStatus,
                                    isDark,
                                  )}`}
                                >
                                  {shipment.shipmentStatus}
                                </span>
                              </td>
                              <td className="px-3 py-2">
                                {shipment.trackingNumber ? (
                                  <a
                                    href={`https://www.17track.net/en#nums=${encodeURIComponent(shipment.trackingNumber)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                                  >
                                    {shipment.trackingNumber}
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                ) : (
                                  <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>—</span>
                                )}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getPaymentStatusBadgeClass(
                                    shipment.paymentStatus,
                                    isDark,
                                  )}`}
                                >
                                  {shipment.paymentStatus}
                                </span>
                              </td>
                              <td className="px-3 py-2 whitespace-nowrap">{formatDate(shipment.expectedDeliveryDate)}</td>
                              <td className="px-3 py-2">
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(shipment)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-violet-500/10 px-2 py-1 text-xs font-semibold text-violet-400"
                                  >
                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteShipment(shipment.id)}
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
                  Showing {shipments.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}-
                  {Math.min(currentPage * pageSize, shipments.length)} of {shipments.length} shipments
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

      <ShipmentModal
        open={modalState.open}
        isDark={isDark}
        mode={modalState.mode}
        initialValues={modalState.shipment}
        onClose={closeModal}
        onSave={handleSaveShipment}
        submitError={submitError}
        productSuggestions={productSuggestions}
      />
    </div>
  );
}