import { useMemo, useState } from 'react';
import {
  DollarSign,
  FileSpreadsheet,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { useSettings } from '../context/SettingsContext';
import { formatRangeDisplay } from '../utils/dateUtils';
import {
  formatCurrencyExact,
  formatDate,
  formatNumber,
  formatPercent,
} from '../utils/formatters';
import DataTable from '../components/common/DataTable';
import ExportControls from '../components/common/ExportControls';
import StatusBadge from '../components/common/StatusBadge';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';

const REPORT_TYPES = [
  {
    id: 'sales',
    label: 'Sales Report',
    description: 'Time-series daily/weekly/monthly sales velocity, units sold, and revenue comparisons.',
    icon: TrendingUp,
  },
  {
    id: 'product',
    label: 'Product Report',
    description: 'Complete SKU-level units sold, order counts, gross/net revenue, ASP, and demand index.',
    icon: Package,
  },
  {
    id: 'customer',
    label: 'Customer Report',
    description: 'Account-level order counts, spending, AOV, inactivity status, and purchase frequency.',
    icon: Users,
  },
  {
    id: 'revenue',
    label: 'Revenue Report',
    description: 'Category & channel revenue accounting separating Gross Revenue, Discounts, Refunds, and Net Revenue.',
    icon: DollarSign,
  },
  {
    id: 'order',
    label: 'Order Report',
    description: 'Full transactional order ledger with customer details, channel, payment method, and status.',
    icon: ShoppingCart,
  },
];

export default function ReportsExport() {
  const { analytics, loading, getTimeSeries } = useAnalytics();
  const { dateWindow } = useDateFilter();
  const { settings } = useSettings();
  const [selectedReport, setSelectedReport] = useState('sales');

  const timeSeries = useMemo(() => getTimeSeries('auto').series, [getTimeSeries]);

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const { summary, products, customers, currentOrders, categoryBreakdown } = analytics;
  const currency = settings.currency;
  const dateRangeLabel = formatRangeDisplay(dateWindow.start, dateWindow.end);

  const reportConfigs = {
    sales: {
      title: 'Sales Performance Report',
      filename: `tailly-sales-report-${dateWindow.preset}`,
      sheetName: 'Sales Report',
      rows: timeSeries,
      columns: [
        { key: 'fullLabel', label: 'Period', sortable: true },
        {
          key: 'orders',
          label: 'Total Orders',
          align: 'right',
          sortable: true,
          accessor: (r) => r.orders,
        },
        {
          key: 'completedOrders',
          label: 'Completed',
          align: 'right',
          sortable: true,
          accessor: (r) => r.completedOrders,
        },
        {
          key: 'unitsSold',
          label: 'Units Sold',
          align: 'right',
          sortable: true,
          accessor: (r) => r.unitsSold,
        },
        {
          key: 'grossRevenue',
          label: 'Gross Sales',
          align: 'right',
          sortable: true,
          accessor: (r) => r.grossRevenue,
          render: (r) => <span className="tabular-nums">{formatCurrencyExact(r.grossRevenue, currency)}</span>,
        },
        {
          key: 'netRevenue',
          label: 'Net Sales',
          align: 'right',
          sortable: true,
          accessor: (r) => r.netRevenue,
          render: (r) => (
            <span className="font-semibold tabular-nums">{formatCurrencyExact(r.netRevenue, currency)}</span>
          ),
        },
        {
          key: 'prevRevenue',
          label: 'Previous Period Net',
          align: 'right',
          sortable: true,
          accessor: (r) => r.prevRevenue,
          render: (r) => <span className="tabular-nums text-slate-500">{formatCurrencyExact(r.prevRevenue, currency)}</span>,
        },
      ],
    },
    product: {
      title: 'Product Analytics Report',
      filename: `tailly-product-report-${dateWindow.preset}`,
      sheetName: 'Product Report',
      rows: products,
      columns: [
        { key: 'sku', label: 'SKU', sortable: true },
        { key: 'name', label: 'Product Name', sortable: true },
        { key: 'category', label: 'Category', sortable: true },
        { key: 'totalQuantitySold', label: 'Qty Sold', align: 'right', sortable: true },
        { key: 'totalOrders', label: 'Orders', align: 'right', sortable: true },
        {
          key: 'totalRevenue',
          label: 'Net Revenue',
          align: 'right',
          sortable: true,
          accessor: (r) => r.totalRevenue,
          render: (r) => <span className="font-semibold tabular-nums">{formatCurrencyExact(r.totalRevenue, currency)}</span>,
        },
        {
          key: 'averageSellingPrice',
          label: 'Avg Price',
          align: 'right',
          sortable: true,
          accessor: (r) => r.averageSellingPrice,
          render: (r) => <span className="tabular-nums">{formatCurrencyExact(r.averageSellingPrice, currency)}</span>,
        },
        {
          key: 'growthPct',
          label: 'Growth %',
          align: 'right',
          sortable: true,
          accessor: (r) => `${r.growthPct}%`,
          render: (r) => <span className="tabular-nums">{formatPercent(r.growthPct)}</span>,
        },
        { key: 'demandScore', label: 'Demand Score', align: 'right', sortable: true },
        {
          key: 'performanceStatus',
          label: 'Status',
          sortable: true,
          accessor: (r) => r.performanceStatus,
          render: (r) => <StatusBadge status={r.performanceStatus} />,
        },
      ],
    },
    customer: {
      title: 'Customer Behavior & Retention Report',
      filename: `tailly-customer-report-${dateWindow.preset}`,
      sheetName: 'Customer Report',
      rows: customers,
      columns: [
        { key: 'name', label: 'Customer Name', sortable: true },
        { key: 'company', label: 'Company', sortable: true },
        { key: 'email', label: 'Email', sortable: true },
        { key: 'phone', label: 'Phone', sortable: false },
        { key: 'totalOrders', label: 'Period Orders', align: 'right', sortable: true },
        { key: 'totalProductsPurchased', label: 'Units', align: 'right', sortable: true },
        {
          key: 'totalSpending',
          label: 'Period Spending',
          align: 'right',
          sortable: true,
          accessor: (r) => r.totalSpending,
          render: (r) => <span className="font-semibold tabular-nums">{formatCurrencyExact(r.totalSpending, currency)}</span>,
        },
        {
          key: 'averageOrderValue',
          label: 'AOV',
          align: 'right',
          sortable: true,
          accessor: (r) => r.averageOrderValue,
          render: (r) => <span className="tabular-nums">{formatCurrencyExact(r.averageOrderValue, currency)}</span>,
        },
        {
          key: 'lastOrderDate',
          label: 'Last Order',
          sortable: true,
          accessor: (r) => formatDate(r.lastOrderDate),
          render: (r) => <span>{formatDate(r.lastOrderDate)}</span>,
        },
        {
          key: 'customerStatus',
          label: 'Status',
          sortable: true,
          accessor: (r) => r.customerStatus,
          render: (r) => <StatusBadge status={r.customerStatus} />,
        },
      ],
    },
    revenue: {
      title: 'Revenue Accounting & Category Breakdown Report',
      filename: `tailly-revenue-report-${dateWindow.preset}`,
      sheetName: 'Revenue Report',
      rows: categoryBreakdown.map((c) => {
        const catProducts = products.filter((p) => p.category === c.category);
        const discounts = catProducts.reduce((s, p) => s + p.discounts, 0);
        const refunds = catProducts.reduce((s, p) => s + p.refunds, 0);
        return {
          ...c,
          discounts: Math.round(discounts * 100) / 100,
          refunds: Math.round(refunds * 100) / 100,
          revSharePct: summary.netRevenue > 0 ? Math.round((c.revenue / summary.netRevenue) * 1000) / 10 : 0,
        };
      }),
      columns: [
        { key: 'category', label: 'Category', sortable: true },
        { key: 'productsCount', label: 'SKUs', align: 'right', sortable: true },
        { key: 'quantitySold', label: 'Units Sold', align: 'right', sortable: true },
        {
          key: 'grossRevenue',
          label: 'Gross Revenue',
          align: 'right',
          sortable: true,
          accessor: (r) => r.grossRevenue,
          render: (r) => <span className="tabular-nums">{formatCurrencyExact(r.grossRevenue, currency)}</span>,
        },
        {
          key: 'discounts',
          label: 'Discounts',
          align: 'right',
          sortable: true,
          accessor: (r) => r.discounts,
          render: (r) => <span className="tabular-nums text-amber-600">{formatCurrencyExact(r.discounts, currency)}</span>,
        },
        {
          key: 'refunds',
          label: 'Refunds',
          align: 'right',
          sortable: true,
          accessor: (r) => r.refunds,
          render: (r) => <span className="tabular-nums text-rose-600">{formatCurrencyExact(r.refunds, currency)}</span>,
        },
        {
          key: 'revenue',
          label: 'Net Revenue',
          align: 'right',
          sortable: true,
          accessor: (r) => r.revenue,
          render: (r) => <span className="font-semibold tabular-nums">{formatCurrencyExact(r.revenue, currency)}</span>,
        },
        {
          key: 'revSharePct',
          label: 'Revenue Share %',
          align: 'right',
          sortable: true,
          accessor: (r) => `${r.revSharePct}%`,
          render: (r) => <span className="tabular-nums">{r.revSharePct}%</span>,
        },
      ],
    },
    order: {
      title: 'Order Transactions Report',
      filename: `tailly-order-report-${dateWindow.preset}`,
      sheetName: 'Order Report',
      rows: currentOrders,
      columns: [
        { key: 'id', label: 'Order ID', sortable: true },
        { key: 'customerName', label: 'Customer', sortable: true },
        { key: 'customerCompany', label: 'Company', sortable: true },
        { key: 'channel', label: 'Channel', sortable: true },
        { key: 'paymentMethod', label: 'Payment', sortable: true },
        { key: 'totalQuantity', label: 'Units', align: 'right', sortable: true },
        {
          key: 'grossAmount',
          label: 'Gross',
          align: 'right',
          sortable: true,
          accessor: (r) => r.grossAmount,
          render: (r) => <span className="tabular-nums">{formatCurrencyExact(r.grossAmount, currency)}</span>,
        },
        {
          key: 'netAmount',
          label: 'Net Revenue',
          align: 'right',
          sortable: true,
          accessor: (r) => r.netAmount,
          render: (r) => <span className="font-semibold tabular-nums">{formatCurrencyExact(r.netAmount, currency)}</span>,
        },
        {
          key: 'orderDate',
          label: 'Order Date',
          sortable: true,
          accessor: (r) => formatDate(r.orderDate, true),
          render: (r) => <span className="whitespace-nowrap">{formatDate(r.orderDate, true)}</span>,
        },
        {
          key: 'status',
          label: 'Status',
          sortable: true,
          accessor: (r) => r.status,
          render: (r) => <StatusBadge status={r.status} />,
        },
      ],
    },
  };

  const activeConfig = reportConfigs[selectedReport];

  const summaryRows = [
    { Metric: 'Company', Value: settings.companyName, Notes: 'Generated by Tailly BI' },
    { Metric: 'Report Type', Value: activeConfig.title, Notes: `Period: ${dateRangeLabel}` },
    { Metric: 'Gross Revenue', Value: formatCurrencyExact(summary.grossRevenue, currency), Notes: 'Before discounts & refunds' },
    { Metric: 'Total Discounts', Value: formatCurrencyExact(summary.totalDiscounts, currency), Notes: 'Applied promotions' },
    { Metric: 'Total Refunds', Value: formatCurrencyExact(summary.totalRefunds, currency), Notes: 'Full & partial refunds' },
    { Metric: 'Net Revenue', Value: formatCurrencyExact(summary.netRevenue, currency), Notes: `${formatPercent(summary.revenueGrowthPct)} vs prior period` },
    { Metric: 'Total Orders', Value: summary.totalOrders, Notes: `${summary.completedOrders} completed, ${summary.pendingOrders} pending, ${summary.cancelledOrders} cancelled` },
    { Metric: 'Total Products Sold', Value: summary.totalProductsSold, Notes: 'Units across fulfilled orders' },
  ];

  return (
    <div className="space-y-6">
      {/* Print-only executive letterhead */}
      <div className="print-only mb-6 border-b border-slate-300 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{settings.companyName}</h1>
            <h2 className="text-base font-semibold text-indigo-700">{activeConfig.title}</h2>
            <p className="mt-1 text-xs text-slate-600">
              Reporting Period: {dateRangeLabel} • Snapshot {formatDate(analytics.referenceDate, true)}
            </p>
          </div>
          <div className="text-right text-xs text-slate-700">
            <p><strong>Net Revenue:</strong> {formatCurrencyExact(summary.netRevenue, currency)}</p>
            <p><strong>Total Orders:</strong> {formatNumber(summary.totalOrders)}</p>
            <p><strong>Units Sold:</strong> {formatNumber(summary.totalProductsSold)}</p>
          </div>
        </div>
      </div>

      {/* Report Type Selector Cards */}
      <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {REPORT_TYPES.map((rt) => {
          const Icon = rt.icon;
          const active = selectedReport === rt.id;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setSelectedReport(rt.id)}
              className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 dark:border-indigo-500/60 dark:bg-indigo-500/15'
                  : 'border-slate-200/85 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-indigo-500/40'
              }`}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{rt.label}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {rt.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Export Bar + Executive Preview Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {activeConfig.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeConfig.rows.length} rows ready for export • Active window: {dateRangeLabel}
            </p>
          </div>
        </div>

        <ExportControls
          filename={activeConfig.filename}
          sheetName={activeConfig.sheetName}
          columns={activeConfig.columns}
          rows={activeConfig.rows}
          summaryRows={summaryRows}
        />
      </div>

      {/* Print-Friendly Executive KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="print-card rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Gross Revenue</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {formatCurrencyExact(summary.grossRevenue, currency)}
          </p>
        </div>
        <div className="print-card rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Net Revenue</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrencyExact(summary.netRevenue, currency)}
          </p>
        </div>
        <div className="print-card rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Orders</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {formatNumber(summary.totalOrders)}
          </p>
        </div>
        <div className="print-card rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Products Sold</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {formatNumber(summary.totalProductsSold)}
          </p>
        </div>
      </div>

      {/* Live Preview Table */}
      <DataTable
        title={`Live Report Preview (${activeConfig.sheetName})`}
        subtitle="Preview matches exact rows included in CSV, Excel (.xlsx), and Print exports"
        data={activeConfig.rows}
        columns={activeConfig.columns}
        initialPageSize={15}
        searchPlaceholder="Filter report rows..."
      />
    </div>
  );
}
