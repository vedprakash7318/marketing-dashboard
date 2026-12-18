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
import { formatCurrency, formatCurrencyExact } from '../utils/formatters';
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
      fullLabel: `${c.name} (${c.city})`,
      totalSpending: c.totalSpending,
    }));

  const reconciliationBars = [
    { stage: 'Gross', amount: summary.grossRevenue, fill: '#3B82F6' },
    { stage: 'Discounts', amount: -summary.totalDiscounts, fill: '#F59E0B' },
    { stage: 'Refunds', amount: -summary.totalRefunds, fill: '#F43F5E' },
    { stage: 'Net', amount: summary.netRevenue, fill: '#10B981' },
  ];

  return (
    <div className="space-y-6">
      {/* 7 Revenue KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        <KPICard
          title="Gross Revenue"
          value={formatCurrency(summary.grossRevenue)}
          growthPct={summary.grossRevenueGrowthPct}
          icon={Banknote}
          accentColor="blue"
          sparklineData={sparkSeries}
          sparklineKey="grossRevenue"
        />
        <KPICard
          title="Net Revenue"
          value={formatCurrency(summary.netRevenue)}
          growthPct={summary.revenueGrowthPct}
          icon={DollarSign}
          accentColor="emerald"
          sparklineData={sparkSeries}
          sparklineKey="netRevenue"
        />
        <KPICard
          title="Discounts"
          value={formatCurrency(summary.totalDiscounts)}
          icon={BadgePercent}
          accentColor="amber"
        />
        <KPICard
          title="Refunds"
          value={formatCurrency(summary.totalRefunds)}
          icon={RotateCcw}
          accentColor="rose"
        />
        <KPICard
          title="Avg Order Value"
          value={formatCurrency(summary.averageOrderValue)}
          growthPct={summary.aovGrowthPct}
          icon={TrendingUp}
          accentColor="indigo"
        />
        <KPICard
          title="Rev / Product"
          value={formatCurrency(summary.revenuePerProduct)}
          icon={Package}
          accentColor="violet"
        />
        <KPICard
          title="Rev / Customer"
          value={formatCurrency(summary.revenuePerCustomer)}
          icon={Users}
          accentColor="sky"
        />
      </div>

      {/* Multi-Granularity Revenue Chart */}
      <ChartCard
        title="Revenue Trend"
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
          height={315}
        />
      </ChartCard>

      {/* Gross-to-Net Bridge + Quarterly + Yearly */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard title="Gross vs Net Breakdown" className="lg:col-span-4">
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
                  tickFormatter={(v) => formatCurrency(v, 'INR', true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Bar dataKey="amount" name="Amount" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {reconciliationBars.map((entry) => (
                    <Cell key={entry.stage} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div>
              <span className="text-slate-500">Gross:</span>{' '}
              <strong className="tabular-nums">{formatCurrencyExact(summary.grossRevenue)}</strong>
            </div>
            <div className="text-right">
              <span className="text-emerald-600 dark:text-emerald-400">Net:</span>{' '}
              <strong className="tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrencyExact(summary.netRevenue)}
              </strong>
            </div>
          </div>
        </ChartCard>

        <ChartCard title="Quarterly Revenue" className="lg:col-span-5">
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={quarterlySeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                  tickFormatter={(v) => formatCurrency(v, 'INR', true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" iconSize={8} />
                <Bar dataKey="grossRevenue" name="Gross" fill="#93C5FD" radius={[4, 4, 0, 0]} />
                <Bar dataKey="netRevenue" name="Net" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Yearly Revenue" className="lg:col-span-3">
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlySeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(v) => formatCurrency(v, 'INR', true)}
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

      {/* Product & Customer Revenue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Top 10 Products by Revenue">
          <ProductPerformanceChart
            products={topRevenueProducts}
            metric="totalRevenue"
            metricLabel="Net Revenue"
            valueType="currency"
            barColor="#4F46E5"
            height={310}
          />
        </ChartCard>

        <ChartCard title="Top 10 Customers by Revenue">
          <div className="h-[310px] w-full">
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
                  tickFormatter={(v) => formatCurrency(v, 'INR', true)}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={138}
                  interval={0}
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

      {/* Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard title="Category Distribution" className="lg:col-span-6">
          <CategoryDistributionPie data={categoryBreakdown} dataKey="revenue" />
        </ChartCard>

        <ChartCard title="Payment Methods" className="lg:col-span-6">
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
                        {formatCurrency(pm.revenue, 'INR', true)}
                      </strong>{' '}
                      ({pct.toFixed(0)}%)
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
