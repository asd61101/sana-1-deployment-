import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  DollarSign,
  Package,
  Percent,
  RefreshCw,
  Ship,
  Target,
  Truck,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import useAppTheme from '../hooks/useAppTheme';
import Navbar from '../components/layout/Navbar';
import { getDashboardRequest } from '../services/products';

const emptyDashboard = {
  generatedAt: null,
  globalMetrics: {
    totalGrossRevenue: 0,
    totalNetProfit: 0,
    totalExpenses: 0,
    totalAdSpendOverall: 0,
    totalAdSpendTikTok: 0,
    totalAdSpendFacebook: 0,
    totalAdSpendGoogle: 0,
    globalDeliveryRate: 0,
    globalProfitMargin: 0,
    netProfitPercentFromRevenue: 0,
    netProfitFromRemittancePercent: 0,
    isRemittanceApplicable: false,
  },
  productKpis: {
    totalProducts: 0,
    averageDeliveryRate: 0,
    averageProfitMargin: 0,
    averageProfitPerOrder: 0,
  },
  stockKpis: {
    totalStockAvailable: 0,
    stockInTransit: 0,
    stockNotPaid: 0,
    lowStockAlerts: 0,
    stockExpectedThisMonth: 0,
    unpaidShipments: 0,
  },
  partnerKpis: {
    totalPartnerPayments: 0,
    totalPaidAmount: 0,
    totalPendingAmount: 0,
    pendingPaymentsCount: 0,
  },
  testingKpis: {
    totalTestingSpend: 0,
    winnerProducts: 0,
    loserProducts: 0,
    totalTestingProducts: 0,
    winRate: 0,
  },
  totals: {
    totalOrders: 0,
    totalLeads: 0,
    totalDeliveredUnits: 0,
    totalShipments: 0,
  },
  formatted: {
    globalMetrics: {
      totalGrossRevenue: '$0.00',
      totalNetProfit: '$0.00',
      totalExpenses: '$0.00',
      totalAdSpendOverall: '$0.00',
      totalAdSpendTikTok: '$0.00',
      totalAdSpendFacebook: '$0.00',
      totalAdSpendGoogle: '$0.00',
      globalDeliveryRate: '0.00%',
      globalProfitMargin: '0.00%',
      netProfitPercentFromRevenue: '0.00%',
      netProfitFromRemittancePercent: '0.00%',
    },
    productKpis: {
      totalProducts: '0',
      averageDeliveryRate: '0.00%',
      averageProfitMargin: '0.00%',
      averageProfitPerOrder: '$0.00',
    },
    stockKpis: {
      totalStockAvailable: '0',
      stockInTransit: '0',
      stockNotPaid: '0',
      lowStockAlerts: '0',
      stockExpectedThisMonth: '0',
      unpaidShipments: '0',
    },
    partnerKpis: {
      totalPartnerPayments: '0',
      totalPaidAmount: '$0.00',
      totalPendingAmount: '$0.00',
      pendingPaymentsCount: '0',
    },
    testingKpis: {
      totalTestingSpend: '$0.00',
      winnerProducts: '0',
      loserProducts: '0',
      totalTestingProducts: '0',
      winRate: '0.00%',
    },
  },
};

const normalizeDashboardPayload = (payload = {}) => ({
  ...emptyDashboard,
  ...payload,
  globalMetrics: {
    ...emptyDashboard.globalMetrics,
    ...(payload.globalMetrics || {}),
  },
  productKpis: {
    ...emptyDashboard.productKpis,
    ...(payload.productKpis || {}),
  },
  stockKpis: {
    ...emptyDashboard.stockKpis,
    ...(payload.stockKpis || {}),
  },
  testingKpis: {
    ...emptyDashboard.testingKpis,
    ...(payload.testingKpis || {}),
  },
  partnerKpis: {
    ...emptyDashboard.partnerKpis,
    ...(payload.partnerKpis || {}),
  },
  totals: {
    ...emptyDashboard.totals,
    ...(payload.totals || {}),
  },
  formatted: {
    ...emptyDashboard.formatted,
    ...(payload.formatted || {}),
    globalMetrics: {
      ...emptyDashboard.formatted.globalMetrics,
      ...(payload.formatted?.globalMetrics || {}),
    },
    productKpis: {
      ...emptyDashboard.formatted.productKpis,
      ...(payload.formatted?.productKpis || {}),
    },
    stockKpis: {
      ...emptyDashboard.formatted.stockKpis,
      ...(payload.formatted?.stockKpis || {}),
    },
    testingKpis: {
      ...emptyDashboard.formatted.testingKpis,
      ...(payload.formatted?.testingKpis || {}),
    },
    partnerKpis: {
      ...emptyDashboard.formatted.partnerKpis,
      ...(payload.formatted?.partnerKpis || {}),
    },
  },
});

function SectionCard({ title, subtitle, children, isDark, className = '' }) {
  return (
    <section
      className={`rounded-2xl border p-5 transition-all duration-300 ${
        isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white'
      } ${className}`}
    >
      <div className="mb-4">
        <h2 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h2>
        {subtitle ? <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p> : null}
      </div>
      {children}
    </section>
  );
}

function KpiCard({ title, value, icon: Icon, state = 'neutral', hint, isDark }) {
  const tone =
    state === 'positive'
      ? 'text-emerald-500'
      : state === 'negative'
        ? 'text-rose-500'
        : isDark
          ? 'text-slate-100'
          : 'text-slate-900';

  const borderTone =
    state === 'positive'
      ? isDark
        ? 'border-emerald-900/50 bg-emerald-950/20'
        : 'border-emerald-200 bg-emerald-50'
      : state === 'negative'
        ? isDark
          ? 'border-rose-900/50 bg-rose-950/20'
          : 'border-rose-200 bg-rose-50'
        : isDark
          ? 'border-slate-800 bg-slate-900/70'
          : 'border-slate-200 bg-white';

  return (
    <div className={`rounded-xl border p-4 ${borderTone}`}>
      <div className="mb-2 flex items-center justify-between">
        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{title}</p>
        <Icon className={`h-4 w-4 ${tone}`} />
      </div>
      <p className={`text-2xl font-bold ${tone}`}>{value}</p>
      {hint ? <p className={`mt-1 text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{hint}</p> : null}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppTheme();
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const isDark = theme === 'dark';

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  };

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      setError('');

      try {
        const response = await getDashboardRequest();
        setDashboard(normalizeDashboardPayload(response?.data));
        setHasLoadedOnce(true);
      } catch (fetchError) {
        setError(fetchError instanceof Error ? fetchError.message : 'Unable to fetch dashboard data.');
        setDashboard(emptyDashboard);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const refreshSilently = () => {
      loadDashboard({ silent: true });
    };

    const onStorage = (event) => {
      if (
        event.key === 'expenses-updated-at' ||
        event.key === 'partner-payments-updated-at' ||
        event.key === 'shipments-updated-at'
      ) {
        refreshSilently();
      }
    };

    window.addEventListener('expenses:updated', refreshSilently);
    window.addEventListener('partner-payments:updated', refreshSilently);
    window.addEventListener('shipments:updated', refreshSilently);
    window.addEventListener('storage', onStorage);

    const intervalId = window.setInterval(refreshSilently, 60000);

    return () => {
      window.removeEventListener('expenses:updated', refreshSilently);
      window.removeEventListener('partner-payments:updated', refreshSilently);
      window.removeEventListener('shipments:updated', refreshSilently);
      window.removeEventListener('storage', onStorage);
      window.clearInterval(intervalId);
    };
  }, [loadDashboard]);

  const globalCards = useMemo(
    () => [
      {
        title: 'Total Gross Revenue',
        value: dashboard.formatted.globalMetrics.totalGrossRevenue,
        icon: DollarSign,
        state: 'positive',
      },
      {
        title: 'Total Net Profit',
        value: dashboard.formatted.globalMetrics.totalNetProfit,
        icon: Wallet,
        state: dashboard.globalMetrics.totalNetProfit >= 0 ? 'positive' : 'negative',
      },
      {
        title: 'Total Expenses',
        value: dashboard.formatted.globalMetrics.totalExpenses,
        icon: Wallet,
        state: 'negative',
      },
      {
        title: 'Total Ad Spend (Overall)',
        value: dashboard.formatted.globalMetrics.totalAdSpendOverall,
        icon: BarChart3,
        state: 'neutral',
      },
      {
        title: 'TikTok Ad Spend',
        value: dashboard.formatted.globalMetrics.totalAdSpendTikTok,
        icon: BarChart3,
        state: 'neutral',
      },
      {
        title: 'Facebook Ad Spend',
        value: dashboard.formatted.globalMetrics.totalAdSpendFacebook,
        icon: BarChart3,
        state: 'neutral',
      },
      {
        title: 'Google Ads Spend',
        value: dashboard.formatted.globalMetrics.totalAdSpendGoogle,
        icon: BarChart3,
        state: 'neutral',
      },
      {
        title: 'Global Delivery Rate',
        value: dashboard.formatted.globalMetrics.globalDeliveryRate,
        icon: Truck,
        state: 'positive',
      },
      {
        title: 'Global Profit Margin',
        value: dashboard.formatted.globalMetrics.globalProfitMargin,
        icon: Percent,
        state: dashboard.globalMetrics.globalProfitMargin >= 0 ? 'positive' : 'negative',
      },
      {
        title: 'Net Profit % from Revenue',
        value: dashboard.formatted.globalMetrics.netProfitPercentFromRevenue,
        icon: Target,
        state: dashboard.globalMetrics.netProfitPercentFromRevenue >= 0 ? 'positive' : 'negative',
      },
      {
        title: 'Net Profit from Remittance %',
        value: dashboard.globalMetrics.isRemittanceApplicable
          ? dashboard.formatted.globalMetrics.netProfitFromRemittancePercent
          : 'N/A',
        icon: Percent,
        state: 'neutral',
        hint: dashboard.globalMetrics.isRemittanceApplicable ? '' : 'No remittance dataset configured',
      },
    ],
    [dashboard],
  );

  const isEmptyData =
    dashboard.productKpis.totalProducts === 0 &&
    dashboard.testingKpis.totalTestingProducts === 0 &&
    dashboard.totals.totalShipments === 0;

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
            <section className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold md:text-xl">Business Intelligence Dashboard</h2>
                <p className={`text-xs md:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Live consolidated KPIs from Products, Expenses, Testing, and Sourcing modules
                </p>
              </div>

              <button
                type="button"
                onClick={() => loadDashboard({ silent: true })}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  isDark
                    ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                }`}
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </section>

            {error ? (
              <div
                className={`rounded-xl border px-4 py-3 text-sm ${
                  isDark
                    ? 'border-rose-900/60 bg-rose-950/40 text-rose-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {error}
              </div>
            ) : null}

            {isLoading ? (
              <div
                className={`rounded-xl border px-4 py-8 text-center text-sm ${
                  isDark
                    ? 'border-slate-800 bg-slate-900 text-slate-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                Loading live dashboard metrics...
              </div>
            ) : (
              <>
                <SectionCard
                  title="Global Business Metrics"
                  subtitle="Live top-level revenue, profitability, spending, and delivery performance"
                  isDark={isDark}
                >
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                    {globalCards.map((card) => (
                      <KpiCard
                        key={card.title}
                        title={card.title}
                        value={card.value}
                        icon={card.icon}
                        state={card.state}
                        hint={card.hint}
                        isDark={isDark}
                      />
                    ))}
                  </div>
                </SectionCard>

                <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                  <SectionCard
                    title="Product KPIs"
                    subtitle="Averages and volume calculated across all products"
                    isDark={isDark}
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <KpiCard
                        title="Total Number of Products"
                        value={dashboard.formatted.productKpis.totalProducts}
                        icon={Package}
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Average Delivery Rate"
                        value={dashboard.formatted.productKpis.averageDeliveryRate}
                        icon={Truck}
                        state="positive"
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Average Profit Margin"
                        value={dashboard.formatted.productKpis.averageProfitMargin}
                        icon={Percent}
                        state={dashboard.productKpis.averageProfitMargin >= 0 ? 'positive' : 'negative'}
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Average Profit per Order"
                        value={dashboard.formatted.productKpis.averageProfitPerOrder}
                        icon={DollarSign}
                        state={dashboard.productKpis.averageProfitPerOrder >= 0 ? 'positive' : 'negative'}
                        isDark={isDark}
                      />
                    </div>
                  </SectionCard>

                  <SectionCard
                    title="Stock KPIs"
                    subtitle="Inventory availability, transit, and risk indicators"
                    isDark={isDark}
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <KpiCard
                        title="Total Stock Available"
                        value={dashboard.formatted.stockKpis.totalStockAvailable}
                        icon={Boxes}
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Stock in Transit"
                        value={dashboard.formatted.stockKpis.stockInTransit}
                        icon={Ship}
                        state="positive"
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Stock Not Yet Paid"
                        value={dashboard.formatted.stockKpis.stockNotPaid}
                        icon={Wallet}
                        state={dashboard.stockKpis.stockNotPaid > 0 ? 'negative' : 'positive'}
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Stock Expected This Month"
                        value={dashboard.formatted.stockKpis.stockExpectedThisMonth}
                        icon={Truck}
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Low Stock Alerts"
                        value={dashboard.formatted.stockKpis.lowStockAlerts}
                        icon={AlertTriangle}
                        state={dashboard.stockKpis.lowStockAlerts > 0 ? 'negative' : 'positive'}
                        isDark={isDark}
                      />
                    </div>
                  </SectionCard>

                  <SectionCard
                    title="Testing KPIs"
                    subtitle="Testing performance outcomes and active testing spend"
                    isDark={isDark}
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <KpiCard
                        title="Total Testing Spend"
                        value={dashboard.formatted.testingKpis.totalTestingSpend}
                        icon={BarChart3}
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Winner Products"
                        value={dashboard.formatted.testingKpis.winnerProducts}
                        icon={ArrowUpRight}
                        state="positive"
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Loser Products"
                        value={dashboard.formatted.testingKpis.loserProducts}
                        icon={ArrowDownRight}
                        state="negative"
                        isDark={isDark}
                      />
                      <KpiCard
                        title="Win Rate"
                        value={dashboard.formatted.testingKpis.winRate}
                        icon={Percent}
                        state={dashboard.testingKpis.winRate >= 50 ? 'positive' : 'neutral'}
                        isDark={isDark}
                      />
                    </div>
                  </SectionCard>
                </section>

                <SectionCard
                  title="Partner Payments KPIs"
                  subtitle="Paid vs pending partner liabilities and payment volume"
                  isDark={isDark}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                      title="Total Partner Payments"
                      value={dashboard.formatted.partnerKpis.totalPartnerPayments}
                      icon={Wallet}
                      isDark={isDark}
                    />
                    <KpiCard
                      title="Total Paid Amount"
                      value={dashboard.formatted.partnerKpis.totalPaidAmount}
                      icon={ArrowUpRight}
                      state="positive"
                      isDark={isDark}
                    />
                    <KpiCard
                      title="Total Pending Amount"
                      value={dashboard.formatted.partnerKpis.totalPendingAmount}
                      icon={ArrowDownRight}
                      state={dashboard.partnerKpis.totalPendingAmount > 0 ? 'negative' : 'positive'}
                      isDark={isDark}
                    />
                    <KpiCard
                      title="Pending Payments Count"
                      value={dashboard.formatted.partnerKpis.pendingPaymentsCount}
                      icon={AlertTriangle}
                      state={dashboard.partnerKpis.pendingPaymentsCount > 0 ? 'negative' : 'positive'}
                      isDark={isDark}
                    />
                  </div>
                </SectionCard>

                {isEmptyData ? (
                  <div
                    className={`rounded-xl border px-4 py-6 text-sm ${
                      isDark
                        ? 'border-slate-800 bg-slate-900 text-slate-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    No operational data found yet. Add products, testing records, shipments, and expenses to populate all dashboard KPIs.
                  </div>
                ) : null}
              </>
            )}

            <p className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
              {dashboard.generatedAt
                ? `Last updated: ${new Date(dashboard.generatedAt).toLocaleString('en-US')}`
                : hasLoadedOnce
                  ? 'Last updated: N/A'
                  : ''}
            </p>
          </main>
        </div>
      </div>
    </div>
  );
}
