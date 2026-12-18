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
  { id: 'sales', label: 'Sales Report', icon: TrendingUp },
  { id: 'product', label: 'Product Report', icon: Package },
  { id: 'customer', label: 'Customer Report', icon: Users },
  { id: 'revenue', label: 'Revenue Report', icon: DollarSign },
  { id: 'order', label: 'Order Report', icon: ShoppingCart },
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
  const dateRangeLabel = formatRangeDisplay(dateWindow.start, dateWindow.end);

  const reportConfigs = {
    sales: {
      title: 'Sales Report',
      filename: `digicoders-sales-report-${dateWindow.preset}`,
      sheetName: 'Sales Report',
      rows: timeSeries,
      columns: [
        { key: 'fullLabel', label: 'Period', sortable: true },
        { key: 'orders', label: 'Orders', align: 'right', sortable: true, accessor: (r) => r.orders },
        { key: 'completedOrders', label: 'Completed', align: 'right', sortable: true, accessor: (r) => r.completedOrders },
        { key: 'unitsSold', label: 'Units', align: 'right', sortable: true, accessor: (r) => r.unitsSold },
        {
          key: 'grossRevenue',
          label: 'Gross (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.grossRevenue,
          render: (r) => <span className="tabular-nums">{formatCurrencyExact(r.grossRevenue)}</span>,
        },
        {
          key: 'netRevenue',
          label: 'Net Sales (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.netRevenue,
          render: (r) => (
            <span className="font-semibold tabular-nums">{formatCurrencyExact(r.netRevenue)}</span>
          ),
        },
      ],
    },
    product: {
      title: 'Product Report',
      filename: `digicoders-product-report-${dateWindow.preset}`,
      sheetName: 'Product Report',
      rows: products,
      columns: [
        { key: 'sku', label: 'SKU', sortable: true },
        { key: 'name', label: 'Product', sortable: true },
        { key: 'category', label: 'Category', sortable: true },
        { key: 'totalQuantitySold', label: 'Qty', align: 'right', sortable: true },
        { key: 'totalOrders', label: 'Orders', align: 'right', sortable: true },
        {
          key: 'totalRevenue',
          label: 'Net Revenue (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.totalRevenue,
          render: (r) => <span className="font-semibold tabular-nums">{formatCurrencyExact(r.totalRevenue)}</span>,
        },
        {
          key: 'growthPct',
          label: 'Growth %',
          align: 'right',
          sortable: true,
          accessor: (r) => `${r.growthPct}%`,
          render: (r) => <span className="tabular-nums">{formatPercent(r.growthPct)}</span>,
        },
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
      title: 'Customer Report',
      filename: `digicoders-customer-report-${dateWindow.preset}`,
      sheetName: 'Customer Report',
      rows: customers,
      columns: [
        { key: 'name', label: 'Customer', sortable: true },
        { key: 'company', label: 'Company', sortable: true },
        { key: 'city', label: 'City', sortable: true },
        { key: 'phone', label: 'Phone', sortable: false },
        { key: 'totalOrders', label: 'Orders', align: 'right', sortable: true },
        {
          key: 'totalSpending',
          label: 'Spending (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.totalSpending,
          render: (r) => <span className="font-semibold tabular-nums">{formatCurrencyExact(r.totalSpending)}</span>,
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
      title: 'Revenue Report',
      filename: `digicoders-revenue-report-${dateWindow.preset}`,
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
        { key: 'quantitySold', label: 'Units', align: 'right', sortable: true },
        {
          key: 'grossRevenue',
          label: 'Gross (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.grossRevenue,
          render: (r) => <span className="tabular-nums">{formatCurrencyExact(r.grossRevenue)}</span>,
        },
        {
          key: 'discounts',
          label: 'Discounts (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.discounts,
          render: (r) => <span className="tabular-nums text-amber-600">{formatCurrencyExact(r.discounts)}</span>,
        },
        {
          key: 'refunds',
          label: 'Refunds (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.refunds,
          render: (r) => <span className="tabular-nums text-rose-600">{formatCurrencyExact(r.refunds)}</span>,
        },
        {
          key: 'revenue',
          label: 'Net Revenue (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.revenue,
          render: (r) => <span className="font-semibold tabular-nums">{formatCurrencyExact(r.revenue)}</span>,
        },
        {
          key: 'revSharePct',
          label: 'Share %',
          align: 'right',
          sortable: true,
          accessor: (r) => `${r.revSharePct}%`,
          render: (r) => <span className="tabular-nums">{r.revSharePct}%</span>,
        },
      ],
    },
    order: {
      title: 'Order Report',
      filename: `digicoders-order-report-${dateWindow.preset}`,
      sheetName: 'Order Report',
      rows: currentOrders,
      columns: [
        { key: 'id', label: 'Order ID', sortable: true },
        { key: 'customerName', label: 'Customer', sortable: true },
        { key: 'channel', label: 'Channel', sortable: true },
        { key: 'paymentMethod', label: 'Payment', sortable: true },
        { key: 'totalQuantity', label: 'Units', align: 'right', sortable: true },
        {
          key: 'netAmount',
          label: 'Net (₹)',
          align: 'right',
          sortable: true,
          accessor: (r) => r.netAmount,
          render: (r) => <span className="font-semibold tabular-nums">{formatCurrencyExact(r.netAmount)}</span>,
        },
        {
          key: 'orderDate',
          label: 'Date',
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
    { Metric: 'Dashboard', Value: settings.companyName, Notes: 'DigiCoders Sales Dashboard' },
    { Metric: 'Report', Value: activeConfig.title, Notes: dateRangeLabel },
    { Metric: 'Gross Revenue', Value: formatCurrencyExact(summary.grossRevenue), Notes: '' },
    { Metric: 'Discounts', Value: formatCurrencyExact(summary.totalDiscounts), Notes: '' },
    { Metric: 'Refunds', Value: formatCurrencyExact(summary.totalRefunds), Notes: '' },
    { Metric: 'Net Revenue', Value: formatCurrencyExact(summary.netRevenue), Notes: '' },
    { Metric: 'Total Orders', Value: summary.totalOrders, Notes: '' },
    { Metric: 'Units Sold', Value: summary.totalProductsSold, Notes: '' },
  ];

  return (
    <div className="space-y-6">
      {/* Print Letterhead */}
      <div className="print-only mb-6 border-b border-slate-300 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">DigiCoders Sales Dashboard</h1>
            <h2 className="text-base font-semibold text-indigo-700">{activeConfig.title}</h2>
            <p className="mt-1 text-xs text-slate-600">{dateRangeLabel}</p>
          </div>
          <div className="text-right text-xs text-slate-700">
            <p><strong>Net:</strong> {formatCurrencyExact(summary.netRevenue)}</p>
            <p><strong>Orders:</strong> {formatNumber(summary.totalOrders)}</p>
          </div>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="no-print grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {REPORT_TYPES.map((rt) => {
          const Icon = rt.icon;
          const active = selectedReport === rt.id;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setSelectedReport(rt.id)}
              className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 dark:border-indigo-500/60 dark:bg-indigo-500/15'
                  : 'border-slate-200/85 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-indigo-500/40'
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-xs font-bold text-slate-900 dark:text-white">{rt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <FileSpreadsheet className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {activeConfig.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeConfig.rows.length} rows • {dateRangeLabel}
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

      <DataTable
        title={activeConfig.title}
        data={activeConfig.rows}
        columns={activeConfig.columns}
        initialPageSize={15}
        searchPlaceholder="Search report..."
      />
    </div>
  );
}
