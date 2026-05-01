import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  TriangleAlert,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import useAppConfig from '../hooks/useAppConfig';
import useAppTheme from '../hooks/useAppTheme';
import { buildDateFilters } from '../lib/dateRange';
import Navbar from '../components/layout/Navbar';
import ProductHeaderBar from '../components/products/ProductHeaderBar';
import ProductModal from '../components/products/ProductModal';
import {
  createProductRequest,
  deleteProductRequest,
  getProductsRequest,
  updateProductRequest,
} from '../services/products';

const columns = [
  { key: 'name', label: 'Product Name', sortable: true },
  { key: 'country', label: 'Country / Market', sortable: true },
  { key: 'status', label: 'Category', sortable: true },
  { key: 'sellingPrice', label: 'Selling Price (USD)', sortable: true },
  { key: 'costPerUnit', label: 'Cost per Unit (USD)', sortable: true },
  { key: 'totalLeads', label: 'Total Leads', sortable: true },
  { key: 'totalOrders', label: 'Total Orders', sortable: true },
  { key: 'totalDeliveredUnits', label: 'Total Delivered Units', sortable: true },
  { key: 'totalConfirms', label: 'Total Confirms', sortable: true },
  { key: 'totalAdSpend', label: 'Total Ad Spend (USD)', sortable: true },
  { key: 'adSpendTikTok', label: 'TikTok Ad Spend (USD)', sortable: true },
  { key: 'adSpendFacebook', label: 'Facebook Ad Spend (USD)', sortable: true },
  { key: 'adSpendGoogle', label: 'Google Ads Spend (USD)', sortable: true },
  { key: 'totalRemittance', label: 'Total Remittance (USD)', sortable: true },
  { key: 'grossRevenue', label: 'Gross Revenue (USD)', sortable: true },
  { key: 'netProfit', label: 'Net Profit (USD)', sortable: true },
  { key: 'profitPerOrder', label: 'Profit per Order (USD)', sortable: true },
  { key: 'costPerDelivered', label: 'Cost per Delivered', sortable: true },
  { key: 'breakEvenCostPerDelivered', label: 'Break-even Cost / Delivered', sortable: true },
  { key: 'breakEvenAdCost', label: 'Break-even Ad Cost', sortable: true },
  { key: 'initialStock', label: 'Initial Stock', sortable: true },
  { key: 'remainingStock', label: 'Remaining Stock', sortable: true },
  { key: 'profitMargin', label: 'Profit Margin (%)', sortable: true },
  { key: 'deliveryRate', label: 'Delivery Rate (%)', sortable: true },
  { key: 'actions', label: 'Actions', sortable: false },
];

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value || 0);

const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value || 0);
const formatPercent = (value) => `${Number(value || 0).toFixed(2)}%`;

const mapApiProduct = (product) => ({
  id: product._id,
  name: product.productName,
  country: product.country,
  status: product.status,
  sellingPrice: Number(product.sellingPrice) || 0,
  costPerUnit: Number(product.costPerUnit) || 0,
  totalLeads: Number(product.totalLeads) || 0,
  totalOrders: Number(product.totalOrders) || 0,
  totalDeliveredUnits: Number(product.totalDeliveredUnits) || 0,
  totalConfirms: Number(product.totalConfirms) || 0,
  totalAdSpend: Number(product.totalAdSpend) || 0,
  adSpendTikTok: Number(product.adSpendTikTok) || 0,
  adSpendFacebook: Number(product.adSpendFacebook) || 0,
  adSpendGoogle: Number(product.adSpendGoogle) || 0,
  totalRemittance: Number(product.totalRemittance) || 0,
  grossRevenue: Number(product.grossRevenue) || 0,
  netProfit: Number(product.netProfit) || 0,
  profitPerOrder: Number(product.profitPerOrder) || 0,
  initialStock: Number(product.initialStock) || 0,
  remainingStock: Number(product.remainingStock) || 0,
  costPerDelivered: Number(product.costPerDelivered) || 0,
  breakEvenCostPerDelivered: Number(product.breakEvenCostPerDelivered) || 0,
  breakEvenAdCost: Number(product.breakEvenAdCost) || 0,
  profitMargin: Number(product.profitMargin) || 0,
  deliveryRate: Number(product.deliveryRate) || 0,
});

const getStatusBadgeClass = (status, isDark) => {
  if (status === 'Active') {
    return isDark ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-600/40' : 'bg-emerald-100 text-emerald-700 ring-emerald-200';
  }

  if (status === 'Testing') {
    return isDark ? 'bg-amber-500/15 text-amber-300 ring-amber-600/40' : 'bg-amber-100 text-amber-700 ring-amber-200';
  }

  return isDark ? 'bg-rose-500/15 text-rose-300 ring-rose-600/40' : 'bg-rose-100 text-rose-700 ring-rose-200';
};

const getStockAlertMeta = (remainingStock) => {
  if (remainingStock <= 10) {
    return {
      level: 'Critical',
      badgeClass: 'bg-rose-600 text-white',
    };
  }

  if (remainingStock <= 20) {
    return {
      level: 'Low Stock',
      badgeClass: 'bg-rose-500/90 text-white',
    };
  }

  return null;
};

export default function Products() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppTheme();
  const { config: appConfig } = useAppConfig();
  const [dateRange, setDateRange] = useState('Custom');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [countryFilter, setCountryFilter] = useState('All Markets');
  const [statusFilter, setStatusFilter] = useState('All Products');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  const [modalState, setModalState] = useState({ open: false, mode: 'add', product: null });
  const [productSubmitError, setProductSubmitError] = useState('');
  const isDark = theme === 'dark';
  const statusFilterOptions = appConfig?.modules?.products?.statusOptions || [];
  const dateRangeOptions = appConfig?.datePresets || [];

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  };

  const pageSize = 6;

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');

    try {
      const dateFilters = buildDateFilters(dateRange, fromDate, toDate);
      const filters = {
        status: statusFilter === 'All Products' ? '' : statusFilter,
        search: searchTerm,
        ...dateFilters,
      };

      const response = await getProductsRequest(filters);
      const mapped = (response?.data || []).map(mapApiProduct);
      setProducts(mapped);
    } catch (error) {
      setFetchError(error instanceof Error ? error.message : 'Unable to fetch products right now.');
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, fromDate, toDate, searchTerm, statusFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const countries = useMemo(() => {
    const unique = [...new Set(products.map((product) => product.country))].sort((a, b) => a.localeCompare(b));
    return ['All Markets', ...unique];
  }, [products]);

  const filteredByCountry = useMemo(() => {
    if (countryFilter === 'All Markets') {
      return products;
    }

    return products.filter((product) => product.country === countryFilter);
  }, [products, countryFilter]);

  const sortedProducts = useMemo(() => {
    const sorted = [...filteredByCountry];
    const { key, direction } = sortConfig;

    sorted.sort((first, second) => {
      const firstValue = first[key];
      const secondValue = second[key];

      if (typeof firstValue === 'string') {
        const result = firstValue.localeCompare(secondValue);
        return direction === 'asc' ? result : -result;
      }

      const result = (firstValue || 0) - (secondValue || 0);
      return direction === 'asc' ? result : -result;
    });

    return sorted;
  }, [filteredByCountry, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / pageSize));

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedProducts.slice(start, start + pageSize);
  }, [sortedProducts, currentPage]);

  const handleSort = (key) => {
    if (!key || key === 'actions') {
      return;
    }

    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleDeleteProduct = async (id) => {
    const confirmed = window.confirm('Delete this product?');

    if (!confirmed) {
      return;
    }

    try {
      const response = await deleteProductRequest(id);
      window.alert(response.message || 'Product deleted successfully.');
      await loadProducts();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to delete product.');
    }
  };

  const handleSaveProduct = async (productInput) => {
    setProductSubmitError('');

    const payload = {
      productName: productInput.name,
      country: productInput.country,
      status: productInput.status,
      sellingPrice: productInput.sellingPrice,
      costPerUnit: productInput.costPerUnit,
      totalLeads: productInput.totalLeads,
      totalOrders: productInput.totalOrders,
      totalDeliveredUnits: productInput.totalDeliveredUnits,
      totalConfirms: productInput.totalConfirms,
      totalAdSpend: productInput.totalAdSpend,
      adSpendTikTok: productInput.adSpendTikTok,
      adSpendFacebook: productInput.adSpendFacebook,
      adSpendGoogle: productInput.adSpendGoogle,
      totalRemittance: productInput.totalRemittance,
      initialStock: productInput.initialStock,
    };

    try {
      if (modalState.mode === 'edit' && productInput.id) {
        const response = await updateProductRequest(productInput.id, payload);
        window.alert(response.message || 'Product updated successfully.');
      } else {
        const response = await createProductRequest(payload);
        window.alert(response.message || 'Product created successfully.');
      }

      await loadProducts();
      setCurrentPage(1);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to save product right now. Please try again.';
      setProductSubmitError(message);
      throw error;
    }
  };

  const openAddModal = () => {
    setProductSubmitError('');
    setModalState({ open: true, mode: 'add', product: null });
  };

  const openEditModal = (product) => {
    setProductSubmitError('');
    setModalState({ open: true, mode: 'edit', product });
  };

  const closeModal = () => {
    setProductSubmitError('');
    setModalState((prev) => ({ ...prev, open: false }));
  };

  const stockAlertCount = products.filter((product) => product.remainingStock <= 20).length;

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
            <ProductHeaderBar
              isDark={isDark}
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              fromDate={fromDate}
              toDate={toDate}
              onFromDateChange={setFromDate}
              onToDateChange={setToDate}
              onAddProduct={openAddModal}
            />

            <section className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Products</p>
                <p className="text-2xl font-bold">{formatNumber(products.length)}</p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Active Products</p>
                <p className="text-2xl font-bold text-emerald-500">
                  {formatNumber(products.filter((product) => product.status === 'Active').length)}
                </p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Testing Products</p>
                <p className="text-2xl font-bold text-amber-500">
                  {formatNumber(products.filter((product) => product.status === 'Testing').length)}
                </p>
              </div>
              <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Paused Products</p>
                <p className="text-2xl font-bold text-rose-500">
                  {formatNumber(products.filter((product) => product.status === 'Paused').length)}
                </p>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-3 md:grid-cols-1">
              <div className={`rounded-xl border p-3 ${isDark ? 'border-rose-900/60 bg-rose-950/20' : 'border-rose-200 bg-rose-50'}`}>
                <p className={`text-xs ${isDark ? 'text-rose-300' : 'text-rose-700'}`}>Low Stock Alerts</p>
                <p className="inline-flex items-center gap-1 text-2xl font-bold text-rose-500">
                  <TriangleAlert className="h-5 w-5" /> {formatNumber(stockAlertCount)}
                </p>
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
                  className={`flex min-w-62.5 flex-1 items-center gap-2 rounded-xl border px-3 py-2 ${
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
                    placeholder="Search by product name or country"
                    className={`w-full bg-transparent text-sm outline-none ${isDark ? 'placeholder:text-slate-500' : 'placeholder:text-slate-400'}`}
                  />
                </div>

                <select
                  value={countryFilter}
                  onChange={(event) => {
                    setCountryFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  {countries.map((country) => (
                    <option key={country}>{country}</option>
                  ))}
                </select>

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

                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className={`rounded-xl border px-3 py-2 text-sm transition ${
                    isDark ? 'border-slate-700 bg-slate-900 hover:bg-slate-800' : 'border-slate-300 bg-white hover:bg-slate-100'
                  }`}
                >
                  Back to Dashboard
                </button>
              </div>

              {isLoading ? (
                <div className={`rounded-xl border px-4 py-6 text-center text-sm ${isDark ? 'border-slate-800 bg-slate-900 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                  Loading products...
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-800/30">
                  <div className="overflow-x-auto">
                    <table className="min-w-400 text-sm">
                      <thead className={isDark ? 'bg-slate-950 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                        <tr>
                          {columns.map((column) => {
                            const activeSort = sortConfig.key === column.key;

                            return (
                              <th
                                key={column.key}
                                className={`px-3 py-3 text-left font-semibold ${column.sortable ? 'cursor-pointer select-none' : ''}`}
                                onClick={() => column.sortable && handleSort(column.key)}
                              >
                                <span className="inline-flex items-center gap-1">
                                  {column.label}
                                  {column.sortable ? (
                                    activeSort ? (
                                      sortConfig.direction === 'asc' ? (
                                        <ArrowUp className="h-3.5 w-3.5" />
                                      ) : (
                                        <ArrowDown className="h-3.5 w-3.5" />
                                      )
                                    ) : (
                                      <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
                                    )
                                  ) : null}
                                </span>
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedProducts.length === 0 ? (
                          <tr>
                            <td colSpan={columns.length} className={`px-3 py-10 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              No products found.
                            </td>
                          </tr>
                        ) : (
                          paginatedProducts.map((product) => {
                            const lowStock = product.remainingStock <= 20;
                            const stockAlertMeta = getStockAlertMeta(product.remainingStock);

                            return (
                              <tr
                                key={product.id}
                                onClick={() => openEditModal(product)}
                                className={`border-t transition ${
                                  isDark
                                    ? `border-slate-800 hover:bg-slate-900/60 ${lowStock ? 'bg-rose-950/30' : ''}`
                                    : `border-slate-200 hover:bg-slate-50 ${lowStock ? 'bg-rose-100/70' : ''}`
                                }`}
                              >
                                <td className="px-3 py-2 font-medium">{product.name}</td>
                                <td className="px-3 py-2">{product.country}</td>
                                <td className="px-3 py-2">
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${getStatusBadgeClass(
                                      product.status,
                                      isDark,
                                    )}`}
                                  >
                                    {product.status === 'Testing' ? 'Testing Lab' : product.status}
                                  </span>
                                </td>
                                <td className="px-3 py-2">{formatCurrency(product.sellingPrice)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.costPerUnit)}</td>
                                <td className="px-3 py-2">{formatNumber(product.totalLeads)}</td>
                                <td className="px-3 py-2">{formatNumber(product.totalOrders)}</td>
                                <td className="px-3 py-2">{formatNumber(product.totalDeliveredUnits)}</td>
                                <td className="px-3 py-2">{formatNumber(product.totalConfirms)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.totalAdSpend)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.adSpendTikTok)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.adSpendFacebook)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.adSpendGoogle)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.totalRemittance)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.grossRevenue)}</td>
                                <td className={`px-3 py-2 font-semibold ${product.netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                  {formatCurrency(product.netProfit)}
                                </td>
                                <td className={`px-3 py-2 font-semibold ${product.profitPerOrder >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                  {formatCurrency(product.profitPerOrder)}
                                </td>
                                <td className="px-3 py-2">{formatCurrency(product.costPerDelivered)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.breakEvenCostPerDelivered)}</td>
                                <td className="px-3 py-2">{formatCurrency(product.breakEvenAdCost)}</td>
                                <td className="px-3 py-2">{formatNumber(product.initialStock)}</td>
                                <td className={`px-3 py-2 ${lowStock ? 'font-semibold text-rose-500' : ''}`}>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${
                                      lowStock
                                        ? 'bg-rose-500/10 text-rose-500'
                                        : isDark
                                          ? 'bg-emerald-500/10 text-emerald-400'
                                          : 'bg-emerald-100 text-emerald-700'
                                    }`}
                                  >
                                    {formatNumber(product.remainingStock)}
                                    {lowStock ? <TriangleAlert className="h-3.5 w-3.5" /> : null}
                                  </span>
                                  {stockAlertMeta ? (
                                    <span
                                      className={`ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${stockAlertMeta.badgeClass}`}
                                    >
                                      <TriangleAlert className="h-3.5 w-3.5" />
                                      {stockAlertMeta.level}
                                    </span>
                                  ) : null}
                                </td>
                                <td className={`px-3 py-2 font-semibold ${product.profitMargin >= 20 ? 'text-emerald-500' : 'text-amber-500'}`}>
                                  {formatPercent(product.profitMargin)}
                                </td>
                                <td className={`px-3 py-2 font-semibold ${product.deliveryRate >= 80 ? 'text-emerald-500' : 'text-amber-500'}`}>
                                  {formatPercent(product.deliveryRate)}
                                </td>
                                <td className="px-3 py-2">
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        openEditModal(product);
                                      }}
                                      className="rounded-lg bg-violet-500/10 px-2 py-1 text-xs font-semibold text-violet-500"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        handleDeleteProduct(product.id);
                                      }}
                                      className="rounded-lg bg-rose-500/10 px-2 py-1 text-xs font-semibold text-rose-500"
                                    >
                                      Delete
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
                  Showing {sortedProducts.length === 0 ? 0 : formatNumber((currentPage - 1) * pageSize + 1)}-
                  {formatNumber(Math.min(currentPage * pageSize, sortedProducts.length))} of {formatNumber(sortedProducts.length)} products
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

      <ProductModal
        open={modalState.open}
        mode={modalState.mode}
        initialValues={modalState.product}
        onClose={closeModal}
        onSave={async (payload) => {
          try {
            await handleSaveProduct(payload);
          } catch (error) {
            setProductSubmitError(
              error instanceof Error
                ? error.message
                : 'Unable to save product right now. Please try again.',
            );
            throw error;
          }
        }}
        submitError={productSubmitError}
        isDark={isDark}
      />
    </div>
  );
}
