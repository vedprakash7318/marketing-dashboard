import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Crown,
  DollarSign,
  Flame,
  Package,
  Repeat,
  ShieldAlert,
  ShoppingCart,
  TrendingUp,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';
import KPICard from '../components/common/KPICard';
import ChartCard from '../components/common/ChartCard';
import ProductThumb from '../components/common/ProductThumb';
import CustomerAvatar from '../components/common/CustomerAvatar';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';
import EmptyState from '../components/common/EmptyState';
import RevenueChart from '../components/charts/RevenueChart';
import SalesBarChart, { OrdersStatusBarChart } from '../components/charts/SalesBarChart';
import { CategoryDistributionPie } from '../components/charts/ProductPerformanceChart';
import CustomerAnalyticsChart, {
  ActiveInactiveDonut,
} from '../components/charts/CustomerAnalyticsChart';

const GRANULARITY_TABS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

export default function OverviewDashboard() {
  const navigate = useNavigate();
  const { analytics, loading, getTimeSeries } = useAnalytics();
  const { showComparison, resetFilter } = useDateFilter();

  const [revGranularity, setRevGranularity] = useState('auto');
  const [ordersGranularity, setOrdersGranularity] = useState('auto');

  const revSeriesResult = useMemo(
    () => getTimeSeries(revGranularity),
    [getTimeSeries, revGranularity]
  );

  const ordersSeriesResult = useMemo(
    () => getTimeSeries(ordersGranularity),
    [getTimeSeries, ordersGranularity]
  );

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const { summary, growthMetrics, sparkSeries, products, customers, categoryBreakdown } = analytics;

  const top5Products = [...products]
    .filter((p) => p.totalQuantitySold > 0)
    .sort((a, b) => b.totalQuantitySold - a.totalQuantitySold || b.totalRevenue - a.totalRevenue)
    .slice(0, 5);
  const maxTop5Qty = top5Products[0]?.totalQuantitySold || 1;

  const topCustomers = [...customers]
    .filter((c) => c.totalSpending > 0)
    .sort((a, b) => b.totalSpending - a.totalSpending)
    .slice(0, 5);
  const maxTopCustSpend = topCustomers[0]?.totalSpending || 1;

  const bestSeller = summary.bestSellingProduct;
  const topRevProduct = summary.highestRevenueProduct;

  return (
    <div className="space-y-4">
      {/* 8 Core KPIs — Clean, No Extra Text */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KPICard
          title="Total Revenue"
          value={formatCurrency(summary.netRevenue)}
          growthPct={summary.revenueGrowthPct}
          icon={DollarSign}
          accentColor="indigo"
          sparklineData={sparkSeries}
          sparklineKey="netRevenue"
          onClick={() => navigate('/revenue')}
        />

        <KPICard
          title="Total Orders"
          value={formatNumber(summary.totalOrders)}
          growthPct={summary.ordersGrowthPct}
          icon={ShoppingCart}
          accentColor="blue"
          sparklineData={sparkSeries}
          sparklineKey="orders"
          onClick={() => navigate('/orders')}
        />

        <KPICard
          title="Products Sold"
          value={formatNumber(summary.totalProductsSold)}
          growthPct={summary.unitsGrowthPct}
          icon={Package}
          accentColor="emerald"
          sparklineData={sparkSeries}
          sparklineKey="unitsSold"
          onClick={() => navigate('/products')}
        />

        <KPICard
          title="Total Customers"
          value={formatNumber(summary.totalCustomers)}
          growthPct={summary.totalCustomersGrowthPct}
          icon={Users}
          accentColor="violet"
          sparklineData={sparkSeries}
          sparklineKey="uniqueCustomers"
          onClick={() => navigate('/customers')}
        />

        <KPICard
          title="Active Customers"
          value={formatNumber(summary.activeCustomers)}
          growthPct={summary.activeCustomersGrowthPct}
          icon={UserCheck}
          accentColor="sky"
          sparklineData={sparkSeries}
          sparklineKey="returningCustomers"
          onClick={() => navigate('/customers')}
        />

        <KPICard
          title="Avg Order Value"
          value={formatCurrency(summary.averageOrderValue)}
          growthPct={summary.aovGrowthPct}
          icon={TrendingUp}
          accentColor="amber"
          sparklineData={sparkSeries}
          sparklineKey="netRevenue"
          onClick={() => navigate('/sales')}
        />

        <KPICard
          title="Top Selling Product"
          value={bestSeller ? `${formatNumber(bestSeller.totalQuantitySold)} units` : '0'}
          subValue={bestSeller?.name}
          growthPct={bestSeller?.quantityGrowthPct}
          icon={Award}
          accentColor="emerald"
          onClick={bestSeller ? () => navigate(`/products/${bestSeller.id}`) : undefined}
        />

        <KPICard
          title="Top Earning Product"
          value={topRevProduct ? formatCurrency(topRevProduct.totalRevenue) : '₹0'}
          subValue={topRevProduct?.name}
          growthPct={topRevProduct?.growthPct}
          icon={Crown}
          accentColor="indigo"
          onClick={topRevProduct ? () => navigate(`/products/${topRevProduct.id}`) : undefined}
        />
      </div>

      {/* Revenue & Orders Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ChartCard
          title="Revenue Trend"
          className="xl:col-span-7"
          actions={
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-800/70">
              {GRANULARITY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRevGranularity(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    revSeriesResult.granularity === tab.id
                      ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        >
          {summary.totalOrders === 0 ? (
            <EmptyState title="No data in range" actionLabel="Reset" onAction={resetFilter} />
          ) : (
            <RevenueChart
              data={revSeriesResult.series}
              showComparison={showComparison}
              height={295}
            />
          )}
        </ChartCard>

        <ChartCard
          title="Orders Status"
          className="xl:col-span-5"
          actions={
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-800/70">
              {GRANULARITY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOrdersGranularity(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    ordersSeriesResult.granularity === tab.id
                      ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        >
          <OrdersStatusBarChart data={ordersSeriesResult.series} height={295} />
        </ChartCard>
      </div>

      {/* Sales Performance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Revenue vs Orders">
          <SalesBarChart data={revSeriesResult.series} height={335} />
        </ChartCard>

        <ChartCard title="Category Share">
          <CategoryDistributionPie data={categoryBreakdown} dataKey="revenue" />
        </ChartCard>

        <ChartCard
          title="Top 5 Products"
          actions={
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              All →
            </button>
          }
        >
          <div className="space-y-3">
            {top5Products.map((p) => {
              const barPct = Math.round((p.totalQuantitySold / maxTop5Qty) * 100);
              return (
                <div
                  key={p.id}
                  onClick={() => navigate(`/products/${p.id}`)}
                  className="cursor-pointer space-y-1.5 rounded-xl p-1.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProductThumb product={p} size="sm" />
                      <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        {p.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatNumber(p.totalQuantitySold)} • {formatCurrency(p.totalRevenue, 'INR', true)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      {/* Customer Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="New vs Returning Customers">
          <CustomerAnalyticsChart data={revSeriesResult.series} height={265} />
        </ChartCard>

        <ChartCard title="Active vs Inactive">
          <ActiveInactiveDonut
            active={summary.activeCustomers}
            inactive={summary.inactiveCustomers}
            neverOrdered={summary.neverOrderedCustomers}
          />
        </ChartCard>

        <ChartCard
          title="Top 5 Customers"
          actions={
            <button
              type="button"
              onClick={() => navigate('/customers')}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              All →
            </button>
          }
        >
          <div className="space-y-3">
            {topCustomers.map((c) => {
              const barPct = Math.round((c.totalSpending / maxTopCustSpend) * 100);
              return (
                <div
                  key={c.id}
                  onClick={() => navigate(`/customers/${c.id}`)}
                  className="cursor-pointer space-y-1.5 rounded-xl p-1.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CustomerAvatar name={c.name} size="sm" />
                      <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        {c.name}
                      </span>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatCurrency(c.totalSpending, 'INR', true)}
                      </span>
                      <span
                        className={`ml-1.5 text-[10px] font-semibold ${
                          c.spendingGrowthPct >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatPercent(c.spendingGrowthPct)}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      {/* Growth Snapshot */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KPICard
          title="Repeat Buyers"
          value={`${growthMetrics.repeatPurchaseRate}%`}
          icon={Repeat}
          accentColor="emerald"
          onClick={() => navigate('/customers')}
        />
        <KPICard
          title="Inactive Revenue Pool"
          value={formatCurrency(growthMetrics.winBackHistoricalValue, 'INR', true)}
          icon={UserMinus}
          accentColor="amber"
          onClick={() => navigate('/customers')}
        />
        <KPICard
          title="Top 10 Customer Share"
          value={`${growthMetrics.top10ConcentrationPct}%`}
          icon={ShieldAlert}
          accentColor="indigo"
          onClick={() => navigate('/revenue')}
        />
        <KPICard
          title="Rising Demand SKUs"
          value={`${growthMetrics.surgingProductsCount}`}
          icon={Flame}
          accentColor="rose"
          onClick={() => navigate('/demand')}
        />
      </div>
    </div>
  );
}
