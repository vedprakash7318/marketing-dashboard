import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowLeft,
  DollarSign,
  Package,
  Percent,
  ShoppingCart,
  Tag,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import {
  formatCurrency,
  formatCurrencyExact,
  formatDate,
  formatNumber,
} from '../utils/formatters';
import KPICard from '../components/common/KPICard';
import ChartCard from '../components/common/ChartCard';
import CustomTooltip from '../components/common/CustomTooltip';
import DataTable from '../components/common/DataTable';
import ProductThumb from '../components/common/ProductThumb';
import StatusBadge from '../components/common/StatusBadge';
import CustomerAvatar from '../components/common/CustomerAvatar';
import EmptyState from '../components/common/EmptyState';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';

export default function ProductDetailView() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { loading, getProductDetail } = useAnalytics();
  const { settings } = useSettings();
  const { isDark } = useTheme();

  const detail = useMemo(() => getProductDetail(productId), [getProductDetail, productId]);

  if (loading) return <DashboardSkeleton />;

  if (!detail) {
    return (
      <EmptyState
        title="Product not found"
        description={`No product matching ID "${productId}" exists in the catalog.`}
        actionLabel="Back to Product Analytics"
        onAction={() => navigate('/products')}
      />
    );
  }

  const { product, trendSeries, granularity, topBuyers, orders } = detail;
  const currency = settings.currency;
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const orderColumns = [
    {
      key: 'orderId',
      label: 'Order ID',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          {row.orderId}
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
          onClick={() => navigate(`/customers/${row.customerId}`)}
          className="text-left hover:underline"
        >
          <p className="font-semibold text-slate-900 dark:text-slate-100">{row.customerName}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{row.customerCompany}</p>
        </button>
      ),
    },
    {
      key: 'quantity',
      label: 'Qty',
      align: 'right',
      sortable: true,
      render: (row) => <span className="font-semibold tabular-nums">{row.quantity}</span>,
    },
    {
      key: 'unitPrice',
      label: 'Unit Price',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums">{formatCurrencyExact(row.unitPrice, currency)}</span>
      ),
    },
    {
      key: 'netAmount',
      label: 'Line Net Revenue',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
          {formatCurrencyExact(row.netAmount, currency)}
        </span>
      ),
    },
    {
      key: 'orderDate',
      label: 'Order Date',
      sortable: true,
      sortValue: (row) => new Date(row.orderDate).getTime(),
      render: (row) => (
        <span className="text-slate-500 dark:text-slate-400">{formatDate(row.orderDate, true)}</span>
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
      {/* Back & Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            aria-label="Back to products"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <ProductThumb product={product} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-bold text-slate-900 dark:text-white">
                {product.name}
              </h2>
              <StatusBadge status={product.performanceStatus} />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              SKU: <span className="font-mono font-semibold">{product.sku}</span> •{' '}
              {product.category} • List Price:{' '}
              <strong className="text-slate-700 dark:text-slate-200">
                {formatCurrencyExact(product.unitPrice, currency)}
              </strong>{' '}
              • Stock: {product.stockOnHand} units
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <StatusBadge status={`Demand: ${product.demandTrend}`} dot={false} />
        </div>
      </div>

      {/* Product KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KPICard
          title="Product Net Revenue"
          value={formatCurrency(product.totalRevenue, currency)}
          growthPct={product.growthPct}
          comparisonLabel={`vs ${formatCurrency(product.prevRevenue, currency, true)} prev`}
          icon={DollarSign}
          accentColor="indigo"
        />
        <KPICard
          title="Total Quantity Sold"
          value={formatNumber(product.totalQuantitySold)}
          growthPct={product.quantityGrowthPct}
          comparisonLabel={`vs ${formatNumber(product.prevQuantitySold)} units prev`}
          icon={Package}
          accentColor="emerald"
        />
        <KPICard
          title="Total Orders"
          value={formatNumber(product.totalOrders)}
          subValue={`${product.demandCustomers} unique buyers`}
          badgeText={`${formatNumber(product.unitsDemanded)} demanded`}
          icon={ShoppingCart}
          accentColor="blue"
        />
        <KPICard
          title="Avg Selling Price"
          value={formatCurrencyExact(product.averageSellingPrice, currency)}
          subValue={`List ${formatCurrencyExact(product.unitPrice, currency)}`}
          badgeText={`${product.revenueSharePct}% rev share`}
          icon={Tag}
          accentColor="violet"
        />
        <KPICard
          title="Demand Score"
          value={`${product.demandScore}/100`}
          growthPct={product.demandGrowthPct}
          comparisonLabel={`${product.demandVelocityPerWeek} units / week`}
          icon={Activity}
          accentColor="amber"
        />
      </div>

      {/* Revenue & Quantity Trends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="Revenue Trend Over Time"
          subtitle={`Net revenue trajectory (${granularity} view)`}
          className="lg:col-span-7"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="prodRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Net Revenue"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#prodRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Units Sold History"
          subtitle={`Quantity sold per ${granularity} bucket`}
          className="lg:col-span-5"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={36} allowDecimals={false} />
                <Tooltip content={<CustomTooltip valueType="number" />} />
                <Bar dataKey="quantity" name="Units Sold" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Top Buying Customers + Discounts/Refunds Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="Top Customers Purchasing This Product"
          subtitle="Click a customer to inspect full account behavior"
          className="lg:col-span-5"
        >
          {topBuyers.length === 0 ? (
            <EmptyState title="No buyers in selected period" description="Expand the global date range to see buyers for this product." />
          ) : (
            <div className="space-y-2.5">
              {topBuyers.slice(0, 6).map((b) => (
                <div
                  key={b.customerId}
                  onClick={() => navigate(`/customers/${b.customerId}`)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CustomerAvatar name={b.customerName} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {b.customerName}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {b.customerCompany} • {b.orders} orders
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {formatCurrency(b.spending, currency)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {b.quantity} units
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Revenue Quality Breakdown"
          subtitle="Gross vs Discounts, Refunds, and Net Revenue for this SKU"
          className="lg:col-span-7"
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Gross Sales</p>
              <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(product.grossRevenue, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/70 p-4 dark:bg-amber-500/10">
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">Discounts</p>
              <p className="mt-1.5 text-lg font-bold tabular-nums text-amber-800 dark:text-amber-200">
                -{formatCurrency(product.discounts, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-rose-50/70 p-4 dark:bg-rose-500/10">
              <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">Refunds</p>
              <p className="mt-1.5 text-lg font-bold tabular-nums text-rose-800 dark:text-rose-200">
                -{formatCurrency(product.refunds, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50/80 p-4 dark:bg-indigo-500/15">
              <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">Net Revenue</p>
              <p className="mt-1.5 text-lg font-bold tabular-nums text-indigo-900 dark:text-white">
                {formatCurrency(product.totalRevenue, currency)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
            <Percent className="h-4 w-4 text-indigo-500 shrink-0" />
            <span>
              This product contributes <strong>{product.revenueSharePct}%</strong> of total net revenue in the selected reporting window.
            </span>
          </div>
        </ChartCard>
      </div>

      {/* Product Sales Order History */}
      <DataTable
        title="SKU Sales History"
        subtitle="All order line items containing this product within the selected date range"
        data={orders}
        columns={orderColumns}
        defaultSortKey="orderDate"
        defaultSortDir="desc"
        searchPlaceholder="Search order ID or customer..."
        searchKeys={['orderId', 'customerName', 'customerCompany', 'status']}
      />
    </div>
  );
}
