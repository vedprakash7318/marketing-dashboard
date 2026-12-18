import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BadgePercent,
  Banknote,
  DollarSign,
  Info,
  Package,
  RotateCcw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import { buildTimeSeriesWithComparison } from '../services/analyticsEngine';
import { formatCurrency, formatCurrencyExact, formatNumber } from '../utils/formatters';
import KPICard from '../components/common/KPICard';
import ChartCard from '../components/common/ChartCard';
import CustomTooltip from '../components/common/CustomTooltip';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';
import RevenueChart from '../components/charts/RevenueChart';
import ProductPerformanceChart, {
  CategoryDistributionPie,
} from '../components/charts/ProductPerformanceChart';

const GRANULARITIES = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
  { id: 'yearly', label: 'Yearly' },
];

export default function RevenueAnalytics() {
  const { dataset, analytics, loading, getTimeSeries } = useAnalytics();
  const { showComparison } = useDateFilter();
  const { settings } = useSettings();
  const { isDark } = useTheme();

  const [granularity, setGranularity] = useState('monthly');

  const revSeries = useMemo(() => getTimeSeries(granularity), [getTimeSeries, granularity]);

  // Dedicated Quarterly & Yearly Multi-Year Overview
  const allTimeWindow = useMemo(() => {
    if (!dataset) return null;
    const maxTs = new Date(dataset.referenceDate).getTime();
    const minTs = dataset.orders.reduce(
      (min, o) => Math.min(min, new Date(o.orderDate).getTime()),
      maxTs
    );
    return {
      start: new Date(minTs),
      end: new Date(maxTs),
      prevStart: new Date(minTs),
      prevEnd: new Date(minTs),
      dayCount: 1095,
    };
  }, [dataset]);

  const quarterlySeries = useMemo(() => {
    if (!dataset || !allTimeWindow) return [];
    return buildTimeSeriesWithComparison(
      dataset.orders,
      allTimeWindow,
      'quarterly',
      Boolean(settings.includePendingRevenue)
    ).series;
  }, [dataset, allTimeWindow, settings.includePendingRevenue]);

  const yearlySeries = useMemo(() => {
    if (!dataset || !allTimeWindow) return [];
    return buildTimeSeriesWithComparison(
      dataset.orders,
      allTimeWindow,
      'yearly',
      Boolean(settings.includePendingRevenue)
    ).series;
  }, [dataset, allTimeWindow, settings.includePendingRevenue]);

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const {
    summary,
    sparkSeries,
    products,
    customers,
    categoryBreakdown,
    paymentBreakdown,
  } = analytics;

  const currency = settings.currency;
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const topRevenueProducts = [...products]
    .filter((p) => p.totalRevenue > 0)
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 10);

  const topRevenueCustomers = [...customers]
    .filter((c) => c.totalSpending > 0)
    .sort((a, b) => b.totalSpending - a.totalSpending)
    .slice(0, 10)
    .map((c) => ({
      shortName: c.name.length > 20 ? c.name.slice(0, 18) + '…' : c.name,
      fullLabel: `${c.name} (${c.company})`,
      totalSpending: c.totalSpending,
    }));

  const reconciliationBars = [
    { stage: 'Gross Revenue', amount: summary.grossRevenue, fill: '#3B82F6' },
    { stage: 'Discounts', amount: -summary.totalDiscounts, fill: '#F59E0B' },
    { stage: 'Refunds', amount: -summary.totalRefunds, fill: '#F43F5E' },
    { stage: 'Net Revenue', amount: summary.netRevenue, fill: '#10B981' },
  ];

  const discountRate =
    summary.grossRevenue > 0 ? (summary.totalDiscounts / summary.grossRevenue) * 100 : 0;
  const refundRate =
    summary.grossRevenue > 0 ? (summary.totalRefunds / summary.grossRevenue) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Revenue Accounting Integrity Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs dark:border-sky-500/25 dark:bg-sky-500/10">
        <div className="flex items-center gap-2.5 text-sky-900 dark:text-sky-200">
          <Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
          <span>
            <strong>Revenue Accounting Standard:</strong>{' '}
            <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-900/60">
              Net Revenue = Gross Revenue − Discounts − Refunds
            </code>
            . Cancelled orders are excluded; gross/net revenue is never conflated with profit since product COGS is outside this dataset.
          </span>
        </div>
      </div>

      {/* 7 Required Revenue KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <KPICard
          title="Total Gross Revenue"
          value={formatCurrency(summary.grossRevenue, currency)}
          growthPct={summary.grossRevenueGrowthPct}
          comparisonLabel={`vs ${formatCurrency(summary.previous.grossRevenue, currency, true)} prev`}
          icon={Banknote}
          accentColor="blue"
          sparklineData={sparkSeries}
          sparklineKey="grossRevenue"
        />
        <KPICard
          title="Net Revenue"
          value={formatCurrency(summary.netRevenue, currency)}
          growthPct={summary.revenueGrowthPct}
          comparisonLabel={`vs ${formatCurrency(summary.previous.netRevenue, currency, true)} prev`}
          icon={DollarSign}
          accentColor="emerald"
          sparklineData={sparkSeries}
          sparklineKey="netRevenue"
        />
        <KPICard
          title="Total Discounts"
          value={formatCurrency(summary.totalDiscounts, currency)}
          subValue={`${discountRate.toFixed(1)}% of gross`}
          badgeText="Promotions"
          icon={BadgePercent}
          accentColor="amber"
        />
        <KPICard
          title="Refund Amount"
          value={formatCurrency(summary.totalRefunds, currency)}
          subValue={`${refundRate.toFixed(1)}% refund rate`}
          badgeText={`${summary.refundedOrders} full refunds`}
          icon={RotateCcw}
          accentColor="rose"
        />
        <KPICard
          title="Average Order Value"
          value={formatCurrency(summary.averageOrderValue, currency)}
          growthPct={summary.aovGrowthPct}
          comparisonLabel={`vs ${formatCurrency(summary.previous.averageOrderValue, currency)} prev`}
          icon={TrendingUp}
          accentColor="indigo"
        />
        <KPICard
          title="Revenue / Product"
          value={formatCurrency(summary.revenuePerProduct, currency)}
          subValue={`Catalog avg ${formatCurrency(summary.revenuePerProductCatalog, currency)}`}
          badgeText="Per active SKU"
          icon={Package}
          accentColor="violet"
        />
        <KPICard
          title="Revenue / Customer"
          value={formatCurrency(summary.revenuePerCustomer, currency)}
          subValue={`${formatNumber(summary.orderingCustomersCount)} buying accounts`}
          badgeText="Per active buyer"
          icon={Users}
          accentColor="sky"
        />
      </div>

      {/* Multi-Granularity Revenue Chart (Daily, Weekly, Monthly, Quarterly, Yearly) */}
      <ChartCard
        title="Revenue Trend & Growth Comparison"
        subtitle={`Inspect Daily, Weekly, Monthly, Quarterly, and Yearly revenue performance`}
        actions={
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-800/70">
            {GRANULARITIES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGranularity(g.id)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  granularity === g.id
                    ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        }
      >
        <RevenueChart
          data={revSeries.series}
          showComparison={showComparison}
          height={325}
        />
      </ChartCard>

      {/* Gross vs Net Reconciliation + Quarterly + Yearly Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="Gross-to-Net Revenue Bridge"
          subtitle="Clear separation of Gross Revenue, Discounts, Refunds & Net Revenue"
          className="lg:col-span-4"
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reconciliationBars} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="stage" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Bar dataKey="amount" name="Amount" radius={[6, 6, 0, 0]} maxBarSize={46}>
                  {reconciliationBars.map((entry) => (
                    <Cell key={entry.stage} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Gross Revenue</span>
              <span className="font-semibold tabular-nums">{formatCurrencyExact(summary.grossRevenue, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-600 dark:text-amber-400">Less Discounts</span>
              <span className="font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                -{formatCurrencyExact(summary.totalDiscounts, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-rose-600 dark:text-rose-400">Less Refunds</span>
              <span className="font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                -{formatCurrencyExact(summary.totalRefunds, currency)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1.5 font-bold text-slate-900 dark:border-slate-800 dark:text-white">
              <span>Recognized Net Revenue</span>
              <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrencyExact(summary.netRevenue, currency)}
              </span>
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="Quarterly Revenue Performance"
          subtitle="Gross vs Net Revenue across historical quarters"
          className="lg:col-span-5"
        >
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={quarterlySeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" iconSize={8} />
                <Bar dataKey="grossRevenue" name="Gross Revenue" fill="#93C5FD" radius={[4, 4, 0, 0]} />
                <Bar dataKey="netRevenue" name="Net Revenue" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Yearly Revenue Growth"
          subtitle="Multi-year gross vs net revenue"
          className="lg:col-span-3"
        >
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlySeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" iconSize={8} />
                <Bar dataKey="grossRevenue" name="Gross" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="netRevenue" name="Net" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Product-wise Revenue + Customer-wise Revenue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Product-wise Revenue (Top 10)"
          subtitle="Net revenue generated per product SKU"
        >
          <ProductPerformanceChart
            products={topRevenueProducts}
            metric="totalRevenue"
            metricLabel="Net Revenue"
            valueType="currency"
            barColor="#4F46E5"
            height={320}
          />
        </ChartCard>

        <ChartCard
          title="Customer-wise Revenue (Top 10)"
          subtitle="Net spending contribution by top accounts"
        >
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topRevenueCustomers}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
                <XAxis
                  type="number"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={140}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Bar dataKey="totalSpending" name="Net Revenue" fill="#0EA5E9" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Revenue Distribution by Category & Payment Method */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="Revenue Distribution by Category"
          subtitle="Net revenue share across product lines"
          className="lg:col-span-6"
        >
          <CategoryDistributionPie data={categoryBreakdown} dataKey="revenue" />
        </ChartCard>

        <ChartCard
          title="Revenue Distribution by Payment Method"
          subtitle="Settlement mix across completed orders"
          className="lg:col-span-6"
        >
          <div className="space-y-3.5">
            {paymentBreakdown.map((pm) => {
              const pct = summary.netRevenue > 0 ? (pm.revenue / summary.netRevenue) * 100 : 0;
              return (
                <div key={pm.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {pm.name}
                    </span>
                    <span className="tabular-nums text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-white">
                        {formatCurrencyExact(pm.revenue, currency)}
                      </strong>{' '}
                      • {pct.toFixed(1)}% ({pm.orders} orders)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
