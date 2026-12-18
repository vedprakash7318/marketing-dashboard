import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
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
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';
import { formatRangeDisplay } from '../utils/dateUtils';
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
  const { dateWindow, showComparison, resetFilter } = useDateFilter();
  const { settings } = useSettings();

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
  const currency = settings.currency;

  const top5Products = [...products]
    .filter((p) => p.totalQuantitySold > 0)
    .sort((a, b) => b.totalQuantitySold - a.totalQuantitySold || b.totalRevenue - a.totalRevenue)
    .slice(0, 5);

  const topCustomers = [...customers]
    .filter((c) => c.totalSpending > 0)
    .sort((a, b) => b.totalSpending - a.totalSpending)
    .slice(0, 5);

  const bestSeller = summary.bestSellingProduct;
  const topRevProduct = summary.highestRevenueProduct;

  return (
    <div className="space-y-6">
      {/* Period context bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs shadow-2xs dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">
            Active Reporting Window:
          </span>
          <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            {formatRangeDisplay(dateWindow.start, dateWindow.end)}
          </span>
          {showComparison && (
            <span className="text-slate-400 dark:text-slate-500">
              compared against {formatRangeDisplay(dateWindow.prevStart, dateWindow.prevEnd)}
            </span>
          )}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          Inactivity rule: <strong className="text-slate-700 dark:text-slate-200">{settings.inactivityDays} days</strong>
          {' • '}
          Cancelled orders excluded from revenue
        </div>
      </div>

      {/* 8 Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KPICard
          title="Total Revenue (Net)"
          value={formatCurrency(summary.netRevenue, currency)}
          subValue={`Gross ${formatCurrency(summary.grossRevenue, currency, true)}`}
          growthPct={summary.revenueGrowthPct}
          comparisonLabel={`vs ${formatCurrency(summary.previous.netRevenue, currency, true)} prev`}
          icon={DollarSign}
          accentColor="indigo"
          sparklineData={sparkSeries}
          sparklineKey="netRevenue"
          onClick={() => navigate('/revenue')}
          delay={0}
        />

        <KPICard
          title="Total Orders"
          value={formatNumber(summary.totalOrders)}
          subValue={`${summary.completedOrders} completed • ${summary.pendingOrders} pending`}
          growthPct={summary.ordersGrowthPct}
          comparisonLabel={`vs ${formatNumber(summary.previous.totalOrders)} prev`}
          icon={ShoppingCart}
          accentColor="blue"
          sparklineData={sparkSeries}
          sparklineKey="orders"
          onClick={() => navigate('/orders')}
          delay={0.03}
        />

        <KPICard
          title="Total Products Sold"
          value={formatNumber(summary.totalProductsSold)}
          subValue="Units across fulfilled orders"
          growthPct={summary.unitsGrowthPct}
          comparisonLabel={`vs ${formatNumber(summary.previous.totalProductsSold)} units prev`}
          icon={Package}
          accentColor="emerald"
          sparklineData={sparkSeries}
          sparklineKey="unitsSold"
          onClick={() => navigate('/products')}
          delay={0.06}
        />

        <KPICard
          title="Total Customers"
          value={formatNumber(summary.totalCustomers)}
          subValue={`${summary.newCustomersInPeriod} new in period`}
          growthPct={summary.totalCustomersGrowthPct}
          comparisonLabel={`vs ${formatNumber(summary.prevTotalCustomers)} accounts prev`}
          icon={Users}
          accentColor="violet"
          sparklineData={sparkSeries}
          sparklineKey="uniqueCustomers"
          onClick={() => navigate('/customers')}
          delay={0.09}
        />

        <KPICard
          title="Active Customers"
          value={formatNumber(summary.activeCustomers)}
          subValue={`Ordered within last ${settings.inactivityDays}d`}
          growthPct={summary.activeCustomersGrowthPct}
          comparisonLabel={`vs ${formatNumber(summary.prevActiveCustomers)} active prev`}
          icon={UserCheck}
          accentColor="sky"
          sparklineData={sparkSeries}
          sparklineKey="returningCustomers"
          onClick={() => navigate('/customers')}
          delay={0.12}
        />

        <KPICard
          title="Average Order Value"
          value={formatCurrency(summary.averageOrderValue, currency)}
          subValue="Net revenue per completed order"
          growthPct={summary.aovGrowthPct}
          comparisonLabel={`vs ${formatCurrency(summary.previous.averageOrderValue, currency)} prev`}
          icon={TrendingUp}
          accentColor="amber"
          sparklineData={sparkSeries}
          sparklineKey="netRevenue"
          onClick={() => navigate('/sales')}
          delay={0.15}
        />

        <KPICard
          title="Best Selling Product"
          value={bestSeller ? `${formatNumber(bestSeller.totalQuantitySold)} units` : 'No sales'}
          subValue={bestSeller ? bestSeller.name : 'No orders in range'}
          growthPct={bestSeller ? bestSeller.quantityGrowthPct : null}
          comparisonLabel={
            bestSeller ? `${bestSeller.totalOrders} orders • ${bestSeller.sku}` : 'Expand date range'
          }
          icon={Award}
          accentColor="emerald"
          badgeText={bestSeller ? undefined : 'No Data'}
          onClick={bestSeller ? () => navigate(`/products/${bestSeller.id}`) : undefined}
          delay={0.18}
        />

        <KPICard
          title="Highest Revenue Product"
          value={topRevProduct ? formatCurrency(topRevProduct.totalRevenue, currency) : formatCurrency(0, currency)}
          subValue={topRevProduct ? topRevProduct.name : 'No revenue in range'}
          growthPct={topRevProduct ? topRevProduct.growthPct : null}
          comparisonLabel={
            topRevProduct
              ? `${formatNumber(topRevProduct.totalQuantitySold)} units • ${topRevProduct.sku}`
              : 'Expand date range'
          }
          icon={Crown}
          accentColor="indigo"
          badgeText={topRevProduct ? undefined : 'No Data'}
          onClick={topRevProduct ? () => navigate(`/products/${topRevProduct.id}`) : undefined}
          delay={0.21}
        />
      </div>

      {/* A. Revenue Overview & B. Orders Overview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <ChartCard
          title="Revenue Overview"
          subtitle={`Net revenue over time (${revSeriesResult.granularity} view) ${
            showComparison ? 'with previous period comparison' : ''
          }`}
          className="xl:col-span-7"
          actions={
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-800/70">
              {GRANULARITY_TABS.map((tab) => {
                const active = revSeriesResult.granularity === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRevGranularity(tab.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          }
        >
          {summary.totalOrders === 0 ? (
            <EmptyState
              title="No revenue in selected window"
              description="Adjust your global date filter to inspect revenue trends."
              actionLabel="Reset Date Filter"
              onAction={resetFilter}
            />
          ) : (
            <RevenueChart
              data={revSeriesResult.series}
              showComparison={showComparison}
              height={310}
            />
          )}
        </ChartCard>

        <ChartCard
          title="Orders Overview"
          subtitle={`Completed (${summary.completedOrders}), Pending (${summary.pendingOrders}), and Cancelled (${summary.cancelledOrders})`}
          className="xl:col-span-5"
          actions={
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-800/70">
              {GRANULARITY_TABS.map((tab) => {
                const active = ordersSeriesResult.granularity === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrdersGranularity(tab.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          }
        >
          {summary.totalOrders === 0 ? (
            <EmptyState
              title="No orders in selected window"
              description="There were no orders placed during this period."
            />
          ) : (
            <OrdersStatusBarChart data={ordersSeriesResult.series} height={310} />
          )}
        </ChartCard>
      </div>

      {/* C. Sales Performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="Sales Performance — Revenue vs Orders"
          subtitle="Dual-axis correlation between net sales volume and order count"
          className="lg:col-span-5"
        >
          <SalesBarChart data={revSeriesResult.series} height={275} />
        </ChartCard>

        <ChartCard
          title="Product Sales Distribution"
          subtitle="Revenue contribution by product category"
          className="lg:col-span-3"
        >
          <CategoryDistributionPie data={categoryBreakdown} dataKey="revenue" />
        </ChartCard>

        <ChartCard
          title="Top 5 Selling Products"
          subtitle="Ranked by total units sold in active window"
          className="lg:col-span-4"
          actions={
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              View all →
            </button>
          }
        >
          {top5Products.length === 0 ? (
            <EmptyState title="No product sales" description="No units sold in this range." />
          ) : (
            <div className="space-y-3">
              {top5Products.map((p, idx) => (
                <div
                  key={p.id}
                  onClick={() => navigate(`/products/${p.id}`)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-4 text-center text-xs font-bold tabular-nums text-slate-400">
                      {idx + 1}
                    </span>
                    <ProductThumb product={p} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {p.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {p.sku} • {formatNumber(p.totalOrders)} orders
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {formatNumber(p.totalQuantitySold)} sold
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatCurrency(p.totalRevenue, currency, true)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>
      </div>

      {/* D. Customer Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="New vs Returning Customers"
          subtitle={`${summary.newCustomersInPeriod} new • ${summary.returningCustomersInPeriod} returning buyers in range`}
          className="lg:col-span-5"
        >
          <CustomerAnalyticsChart data={revSeriesResult.series} height={250} />
        </ChartCard>

        <ChartCard
          title="Active vs Inactive Customers"
          subtitle={`Based on ${settings.inactivityDays}-day configurable inactivity window`}
          className="lg:col-span-3"
          actions={
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="text-[11px] font-medium text-slate-500 underline hover:text-indigo-600 dark:text-slate-400"
            >
              Configure
            </button>
          }
        >
          <ActiveInactiveDonut
            active={summary.activeCustomers}
            inactive={summary.inactiveCustomers}
            neverOrdered={summary.neverOrderedCustomers}
          />
        </ChartCard>

        <ChartCard
          title="Top Customers by Spending"
          subtitle="Highest net spending accounts in period"
          className="lg:col-span-4"
          actions={
            <button
              type="button"
              onClick={() => navigate('/customers')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              View all →
            </button>
          }
        >
          {topCustomers.length === 0 ? (
            <EmptyState title="No customer orders" description="No spending recorded in range." />
          ) : (
            <div className="space-y-3">
              {topCustomers.map((c) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/customers/${c.id}`)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CustomerAvatar name={c.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {c.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {c.company} • {c.totalOrders} orders
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {formatCurrency(c.totalSpending, currency)}
                    </p>
                    <p
                      className={`text-[11px] font-medium ${
                        c.spendingGrowthPct >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatPercent(c.spendingGrowthPct)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>
      </div>

      {/* Company Growth Perspectives & Action Center */}
      <ChartCard
        title="Company Growth Perspectives & Strategic Levers"
        subtitle="Retention health, revenue concentration risk, win-back pipeline, and revenue leakage analysis"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div
            onClick={() => navigate('/customers')}
            className="cursor-pointer rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/15"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Repeat Buyer Retention
              </span>
              <Repeat className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {growthMetrics.repeatPurchaseRate}%
            </p>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
              {growthMetrics.repeatBuyersCount} of {growthMetrics.buyersWithOrdersCount} buying accounts ordered 2+ times
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Inspect Customer Cohorts <ArrowRight className="h-3 w-3" />
            </span>
          </div>

          <div
            onClick={() => navigate('/customers')}
            className="cursor-pointer rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 transition hover:border-amber-300 hover:bg-amber-50 dark:border-amber-500/25 dark:bg-amber-500/10 dark:hover:bg-amber-500/15"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Win-Back Opportunity Pool
              </span>
              <UserMinus className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {formatCurrency(growthMetrics.winBackHistoricalValue, currency, true)}
            </p>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
              Past spend across {growthMetrics.inactiveCustomersCount} dormant accounts (&gt;{settings.inactivityDays}d) + {summary.neverOrderedCustomers} never ordered
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              Launch Reactivation List <ArrowRight className="h-3 w-3" />
            </span>
          </div>

          <div
            onClick={() => navigate('/revenue')}
            className="cursor-pointer rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/15"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                Revenue Concentration (Risk)
              </span>
              <ShieldAlert className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {growthMetrics.top10ConcentrationPct}%
            </p>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
              Revenue from Top 10 customers • Top 5 SKUs drive {growthMetrics.top5ProductSharePct}% of sales
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              Analyze Revenue Mix <ArrowRight className="h-3 w-3" />
            </span>
          </div>

          <div
            onClick={() => navigate('/demand')}
            className="cursor-pointer rounded-xl border border-rose-200/80 bg-rose-50/50 p-4 transition hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/25 dark:bg-rose-500/10 dark:hover:bg-rose-500/15"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                Demand & Leakage Signals
              </span>
              <Flame className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {growthMetrics.surgingProductsCount} Scaling SKUs
            </p>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
              {growthMetrics.decliningProductsCount} cooling SKUs • {formatCurrency(growthMetrics.cancelledLostGross, currency, true)} cancelled & {growthMetrics.discountRatePct}% avg discount
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              Inspect Demand Trends <ArrowRight className="h-3 w-3" />
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-indigo-500" />
          <span>
            <strong>Growth Recommendation:</strong> Prioritize cross-selling catalog items to your{' '}
            <strong>{growthMetrics.repeatBuyersCount} repeat buyers</strong>, re-engage{' '}
            <strong>{growthMetrics.inactiveCustomersCount} dormant accounts</strong>, and expand stock on{' '}
            <strong>{growthMetrics.surgingProductsCount} rising-demand products</strong>.
          </span>
        </div>
      </ChartCard>
    </div>
  );
}
