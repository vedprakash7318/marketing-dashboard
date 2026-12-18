import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DollarSign,
  Layers,
  Percent,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { useTheme } from '../context/ThemeContext';
import {
  formatCurrency,
  formatCurrencyExact,
  formatDate,
  formatDecimal,
  formatNumber,
} from '../utils/formatters';
import KPICard from '../components/common/KPICard';
import ChartCard from '../components/common/ChartCard';
import CustomTooltip from '../components/common/CustomTooltip';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';
import SalesBarChart from '../components/charts/SalesBarChart';
import { CategoryDistributionPie } from '../components/charts/ProductPerformanceChart';

export default function SalesAnalytics() {
  const navigate = useNavigate();
  const { analytics, loading, getTimeSeries } = useAnalytics();
  const { dateWindow, resetFilter } = useDateFilter();
  const { isDark } = useTheme();
  const [granularity, setGranularity] = useState('auto');

  const tsResult = useMemo(() => getTimeSeries(granularity), [getTimeSeries, granularity]);

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const {
    summary,
    sparkSeries,
    categoryBreakdown,
    channelBreakdown,
    ordersByDayOfWeek,
    currentOrders,
  } = analytics;

  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const avgDailyRevenue = summary.netRevenue / Math.max(1, dateWindow.dayCount);
  const prevDailyRevenue = summary.previous.netRevenue / Math.max(1, dateWindow.dayCount);
  const dailyGrowth =
    prevDailyRevenue > 0 ? ((avgDailyRevenue - prevDailyRevenue) / prevDailyRevenue) * 100 : 0;

  const completedRate =
    summary.totalOrders > 0 ? (summary.completedOrders / summary.totalOrders) * 100 : 0;
  const avgItemsPerOrder =
    summary.completedOrders > 0 ? summary.totalProductsSold / summary.completedOrders : 0;

  const salesColumns = [
    {
      key: 'id',
      label: 'Order ID',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          {row.id}
        </span>
      ),
    },
    {
      key: 'customerName',
      label: 'Customer',
      sortable: true,
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/customers/${row.customerId}`);
          }}
          className="text-left hover:underline"
        >
          <p className="font-semibold text-slate-900 dark:text-slate-100">{row.customerName}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{row.customerCompany}</p>
        </button>
      ),
    },
    { key: 'channel', label: 'Channel', sortable: true },
    {
      key: 'totalQuantity',
      label: 'Units',
      align: 'right',
      sortable: true,
      render: (row) => <span className="tabular-nums font-medium">{row.totalQuantity}</span>,
    },
    {
      key: 'netAmount',
      label: 'Net Sales',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
          {formatCurrencyExact(row.netAmount)}
        </span>
      ),
    },
    {
      key: 'orderDate',
      label: 'Date',
      sortable: true,
      sortValue: (row) => new Date(row.orderDate).getTime(),
      render: (row) => (
        <span className="whitespace-nowrap text-slate-500 dark:text-slate-400">
          {formatDate(row.orderDate)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KPICard
          title="Net Sales"
          value={formatCurrency(summary.netRevenue)}
          growthPct={summary.revenueGrowthPct}
          icon={DollarSign}
          accentColor="indigo"
          sparklineData={sparkSeries}
          sparklineKey="netRevenue"
        />
        <KPICard
          title="Daily Avg"
          value={formatCurrency(avgDailyRevenue)}
          growthPct={dailyGrowth}
          icon={TrendingUp}
          accentColor="blue"
          sparklineData={sparkSeries}
          sparklineKey="netRevenue"
        />
        <KPICard
          title="Units Sold"
          value={formatNumber(summary.totalProductsSold)}
          growthPct={summary.unitsGrowthPct}
          icon={ShoppingBag}
          accentColor="emerald"
          sparklineData={sparkSeries}
          sparklineKey="unitsSold"
        />
        <KPICard
          title="Items / Order"
          value={formatDecimal(avgItemsPerOrder, 2)}
          icon={Layers}
          accentColor="violet"
        />
        <KPICard
          title="Completion Rate"
          value={`${completedRate.toFixed(1)}%`}
          icon={Percent}
          accentColor="sky"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <ChartCard
          title="Sales vs Orders"
          className="xl:col-span-8"
          actions={
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-800/70">
              {['daily', 'weekly', 'monthly', 'yearly'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                    tsResult.granularity === g
                      ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          }
        >
          <SalesBarChart data={tsResult.series} height={300} />
        </ChartCard>

        <ChartCard title="Sales by Channel" className="xl:col-span-4">
          <div className="space-y-4 pt-2">
            {channelBreakdown.map((ch) => {
              const pct = summary.netRevenue > 0 ? (ch.revenue / summary.netRevenue) * 100 : 0;
              return (
                <div key={ch.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {ch.name}
                    </span>
                    <span className="tabular-nums text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-white">
                        {formatCurrency(ch.revenue, 'INR', true)}
                      </strong>{' '}
                      ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-blue-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard title="Day-of-Week Sales" className="lg:col-span-7">
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordersByDayOfWeek} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="day" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tickFormatter={(v) => formatCurrency(v, 'INR', true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Bar dataKey="revenue" name="Net Sales" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Category Sales" className="lg:col-span-5">
          <CategoryDistributionPie data={categoryBreakdown} dataKey="revenue" />
        </ChartCard>
      </div>

      <DataTable
        title="Sales Orders"
        data={currentOrders}
        columns={salesColumns}
        defaultSortKey="orderDate"
        defaultSortDir="desc"
        searchPlaceholder="Search order or customer..."
        searchKeys={['id', 'customerName', 'customerCompany', 'channel', 'status']}
        onResetEmpty={resetFilter}
      />
    </div>
  );
}
