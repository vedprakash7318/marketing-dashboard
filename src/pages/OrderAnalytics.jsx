import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  ShoppingCart,
  X,
  XCircle,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import { buildTimeSeriesWithComparison } from '../services/analyticsEngine';
import {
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
import { OrdersStatusBarChart } from '../components/charts/SalesBarChart';

export default function OrderAnalytics() {
  const navigate = useNavigate();
  const { dataset, analytics, loading, getTimeSeries } = useAnalytics();
  const { dateWindow, resetFilter } = useDateFilter();
  const { settings } = useSettings();
  const { isDark } = useTheme();

  const [periodGranularity, setPeriodGranularity] = useState('weekly');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const periodSeries = useMemo(
    () => getTimeSeries(periodGranularity),
    [getTimeSeries, periodGranularity]
  );

  // Yearly comparison across all available dataset years
  const yearlyAllTimeSeries = useMemo(() => {
    if (!dataset) return [];
    const maxTs = new Date(dataset.referenceDate).getTime();
    const minTs = dataset.orders.reduce(
      (min, o) => Math.min(min, new Date(o.orderDate).getTime()),
      maxTs
    );
    return buildTimeSeriesWithComparison(
      dataset.orders,
      {
        start: new Date(minTs),
        end: new Date(maxTs),
        prevStart: new Date(minTs),
        prevEnd: new Date(minTs),
        dayCount: 1095,
      },
      'yearly',
      Boolean(settings.includePendingRevenue)
    ).series;
  }, [dataset, settings.includePendingRevenue]);

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const {
    summary,
    sparkSeries,
    currentOrders,
    ordersByDayOfWeek,
    ordersByHour,
    orderValueDistribution,
  } = analytics;

  const currency = settings.currency;
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const statusDistribution = [
    { name: 'Completed', value: summary.completedOrders, color: '#10B981' },
    { name: 'Pending', value: summary.pendingOrders, color: '#F59E0B' },
    { name: 'Cancelled', value: summary.cancelledOrders, color: '#F43F5E' },
    { name: 'Refunded', value: summary.refundedOrders, color: '#A855F7' },
  ];

  const filteredOrders =
    statusFilter === 'All'
      ? currentOrders
      : currentOrders.filter((o) => o.status === statusFilter);

  const avgOrdersGrowth =
    summary.prevAvgOrdersPerDay > 0
      ? ((summary.avgOrdersPerDay - summary.prevAvgOrdersPerDay) / summary.prevAvgOrdersPerDay) * 100
      : 0;

  const orderColumns = [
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
    {
      key: 'items',
      label: 'Products',
      sortable: false,
      render: (row) => (
        <div className="max-w-[260px]">
          <p className="truncate font-medium text-slate-800 dark:text-slate-200">
            {row.items[0]?.quantity}× {row.items[0]?.productName}
          </p>
          {row.items.length > 1 && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              +{row.items.length - 1} other SKU{row.items.length - 1 > 1 ? 's' : ''} ({row.totalQuantity} total units)
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'netAmount',
      label: 'Order Amount',
      align: 'right',
      sortable: true,
      render: (row) => (
        <div className="tabular-nums">
          <span className="font-semibold text-slate-900 dark:text-white">
            {row.status === 'Cancelled'
              ? formatCurrencyExact(row.grossAmount, currency)
              : formatCurrencyExact(row.netAmount, currency)}
          </span>
          {row.discountAmount > 0 && row.status !== 'Cancelled' && (
            <span className="block text-[10px] text-amber-600 dark:text-amber-400">
              -{formatCurrencyExact(row.discountAmount, currency)} disc.
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'orderDate',
      label: 'Date',
      sortable: true,
      sortValue: (row) => new Date(row.orderDate).getTime(),
      render: (row) => (
        <span className="whitespace-nowrap text-slate-500 dark:text-slate-400">
          {formatDate(row.orderDate, true)}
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
      {/* Order KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KPICard
          title="Total Orders"
          value={formatNumber(summary.totalOrders)}
          growthPct={summary.ordersGrowthPct}
          comparisonLabel={`vs ${formatNumber(summary.previous.totalOrders)} prev`}
          icon={ShoppingCart}
          accentColor="indigo"
          sparklineData={sparkSeries}
          sparklineKey="orders"
        />
        <KPICard
          title="Completed Orders"
          value={formatNumber(summary.completedOrders)}
          subValue={`${summary.totalOrders > 0 ? ((summary.completedOrders / summary.totalOrders) * 100).toFixed(1) : 0}% completion rate`}
          badgeText={`${summary.refundedOrders} refunded`}
          icon={CheckCircle2}
          accentColor="emerald"
        />
        <KPICard
          title="Pending Orders"
          value={formatNumber(summary.pendingOrders)}
          subValue="Awaiting fulfillment"
          badgeText="In pipeline"
          icon={Clock}
          accentColor="amber"
        />
        <KPICard
          title="Cancelled Orders"
          value={formatNumber(summary.cancelledOrders)}
          subValue={`${summary.totalOrders > 0 ? ((summary.cancelledOrders / summary.totalOrders) * 100).toFixed(1) : 0}% cancellation rate`}
          badgeText="Excluded from revenue"
          icon={XCircle}
          accentColor="rose"
        />
        <KPICard
          title="Average Orders / Day"
          value={formatDecimal(summary.avgOrdersPerDay, 1)}
          growthPct={avgOrdersGrowth}
          comparisonLabel={`Across ${dateWindow.dayCount} days`}
          icon={CalendarClock}
          accentColor="blue"
        />
      </div>

      {/* Orders by Week / Month / Year + Order Status Distribution */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <ChartCard
          title="Orders by Week, Month & Year"
          subtitle="Stacked order status volume over time"
          className="xl:col-span-8"
          actions={
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-800/70">
              {['daily', 'weekly', 'monthly', 'yearly'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setPeriodGranularity(g)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                    periodGranularity === g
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
          <OrdersStatusBarChart data={periodSeries.series} height={300} />
        </ChartCard>

        <ChartCard
          title="Order Status Distribution"
          subtitle="Breakdown across all order outcomes"
          className="xl:col-span-4"
        >
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {statusDistribution.map((s) => (
                    <Cell key={s.name} fill={s.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip valueType="number" />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            {statusDistribution.map((s) => {
              const pct = summary.totalOrders > 0 ? ((s.value / summary.totalOrders) * 100).toFixed(1) : '0.0';
              return (
                <div
                  key={s.name}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60"
                >
                  <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                    {s.value} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      {/* Most Active Ordering Periods + Order Value Distribution + Multi-Year Trajectory */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          title="Most Active Ordering Days"
          subtitle="Order count distribution by weekday"
        >
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordersByDayOfWeek} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="day" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={34} allowDecimals={false} />
                <Tooltip content={<CustomTooltip valueType="number" />} />
                <Bar dataKey="orders" name="Orders" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Peak Ordering Hours"
          subtitle="Hourly activity pattern across business hours"
        >
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ordersByHour} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="hourGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="hour" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={34} allowDecimals={false} />
                <Tooltip content={<CustomTooltip valueType="number" />} />
                <Area type="monotone" dataKey="orders" name="Orders" stroke="#0EA5E9" strokeWidth={2} fill="url(#hourGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Order Value Distribution"
          subtitle="Orders segmented by ticket size brackets"
        >
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orderValueDistribution} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={34} allowDecimals={false} />
                <Tooltip content={<CustomTooltip valueType="number" />} />
                <Bar dataKey="orders" name="Orders" fill="#8B5CF6" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Multi-year summary strip */}
      <ChartCard
        title="Annual Order Volume Growth (Full Historical Dataset)"
        subtitle="Multi-year order trend across 2024–2026"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {yearlyAllTimeSeries.map((yr) => (
            <div
              key={yr.key}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {yr.fullLabel}
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(yr.orders)} orders
                </p>
              </div>
              <div className="text-right text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                <p className="text-emerald-600 dark:text-emerald-400">{yr.completedOrders} completed</p>
                <p>{yr.cancelledOrders} cancelled</p>
              </div>
            </div>
          ))}
        </div>
      </ChartCard>

      {/* Detailed Order Table */}
      <DataTable
        title="Detailed Order Ledger"
        subtitle="Click any order row to inspect full line items, discounts, and refunds"
        data={filteredOrders}
        columns={orderColumns}
        defaultSortKey="orderDate"
        defaultSortDir="desc"
        searchPlaceholder="Search order ID, customer, product..."
        searchKeys={[
          'id',
          'customerName',
          'customerCompany',
          'status',
          (row) => row.items.map((i) => i.productName).join(' '),
        ]}
        onRowClick={(row) => setSelectedOrder(row)}
        onResetEmpty={() => {
          setStatusFilter('All');
          resetFilter();
        }}
        toolbarExtra={
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Completed', 'Pending', 'Cancelled', 'Refunded'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === st
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      />

      {/* Order Line-Item Inspector Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-mono text-base font-bold text-slate-900 dark:text-white">
                    {selectedOrder.id}
                  </h3>
                  <StatusBadge status={selectedOrder.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Placed {formatDate(selectedOrder.orderDate, true)} • {selectedOrder.channel} •{' '}
                  {selectedOrder.paymentMethod}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-800/60">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Customer: </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrder(null);
                    navigate(`/customers/${selectedOrder.customerId}`);
                  }}
                  className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {selectedOrder.customerName} ({selectedOrder.customerCompany})
                </button>
              </div>
              <span className="tabular-nums text-slate-600 dark:text-slate-300">
                {selectedOrder.totalQuantity} units
              </span>
            </div>

            <div className="mt-4 max-h-60 overflow-y-auto rounded-xl border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Unit</th>
                    <th className="px-3 py-2 text-right">Net Line</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedOrder.items.map((item) => (
                    <tr key={item.productId}>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(null);
                            navigate(`/products/${item.productId}`);
                          }}
                          className="font-medium text-slate-800 hover:text-indigo-600 hover:underline dark:text-slate-200 dark:hover:text-indigo-400"
                        >
                          {item.productName}
                        </button>
                        <p className="font-mono text-[10px] text-slate-400">{item.sku}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{item.quantity}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatCurrencyExact(item.unitPrice, currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                        {formatCurrencyExact(item.netAmount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4 dark:border-slate-800">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Gross Subtotal</p>
                <p className="mt-0.5 font-semibold tabular-nums">
                  {formatCurrencyExact(selectedOrder.grossAmount, currency)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Discounts</p>
                <p className="mt-0.5 font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                  -{formatCurrencyExact(selectedOrder.discountAmount, currency)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Refunds</p>
                <p className="mt-0.5 font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  -{formatCurrencyExact(selectedOrder.refundAmount, currency)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Net Recognized</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {formatCurrencyExact(selectedOrder.netAmount, currency)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
