import { useMemo, useState } from 'react';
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
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  DollarSign,
  Layers,
  Mail,
  MapPin,
  Package,
  Percent,
  Phone,
  Repeat,
  ShoppingCart,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import {
  formatCurrency,
  formatCurrencyExact,
  formatDate,
  formatDecimal,
  formatNumber,
  formatRelativeDays,
} from '../utils/formatters';
import KPICard from '../components/common/KPICard';
import ChartCard from '../components/common/ChartCard';
import CustomTooltip from '../components/common/CustomTooltip';
import DataTable from '../components/common/DataTable';
import CustomerAvatar from '../components/common/CustomerAvatar';
import ProductThumb from '../components/common/ProductThumb';
import GlobalSearchBar from '../components/common/GlobalSearchBar';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';

export default function CustomerDetailView() {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const { loading, getCustomerDetail } = useAnalytics();
  const { settings } = useSettings();
  const { isDark } = useTheme();

  const [productListTab, setProductListTab] = useState('purchased');
  const [selectedProductIdState, setSelectedProductIdState] = useState(null);
  const [singleProdMetric, setSingleProdMetric] = useState('spending');

  const detail = useMemo(() => getCustomerDetail(customerId), [getCustomerDetail, customerId]);

  const activeProduct = useMemo(() => {
    const list = detail?.mostPurchasedProducts || [];
    if (list.length === 0) return null;
    const matched = list.find((p) => p.productId === selectedProductIdState);
    return matched || list[0];
  }, [detail, selectedProductIdState]);

  const purchasedProducts = detail?.mostPurchasedProducts || [];

  if (loading) return <DashboardSkeleton />;

  if (!detail) {
    return (
      <EmptyState
        title="Customer not found"
        description={`No customer account matching "${customerId}" was found.`}
        actionLabel="Back to Customer Analytics"
        onAction={() => navigate('/customers')}
      />
    );
  }

  const { customer, monthlyBehavior, unpurchasedProducts, categoryAffinity, orders } = detail;
  const currency = settings.currency;
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const purchasedColumns = [
    {
      key: 'productName',
      label: 'Product Name',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <ProductThumb product={row} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
              {row.productName}
            </p>
            <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {row.sku} • {row.category}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'orders',
      label: 'Orders',
      align: 'right',
      sortable: true,
      render: (row) => <span className="tabular-nums font-medium">{formatNumber(row.orders)}</span>,
    },
    {
      key: 'quantity',
      label: 'Total Qty',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
          {formatNumber(row.quantity)}
        </span>
      ),
    },
    {
      key: 'avgQtyPerOrder',
      label: 'Avg Qty / Order',
      align: 'right',
      sortable: true,
      render: (row) => <span className="tabular-nums">{formatDecimal(row.avgQtyPerOrder, 1)}</span>,
    },
    {
      key: 'avgPricePaid',
      label: 'Avg Paid Price',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums">{formatCurrencyExact(row.avgPricePaid, currency)}</span>
      ),
    },
    {
      key: 'spending',
      label: 'Total Net Spend',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-bold tabular-nums text-slate-900 dark:text-white">
          {formatCurrencyExact(row.spending, currency)}
        </span>
      ),
    },
    {
      key: 'shareOfCustomerSpendPct',
      label: 'Wallet Share',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
          {row.shareOfCustomerSpendPct}%
        </span>
      ),
    },
    {
      key: 'lastPurchasedDate',
      label: 'Last Bought',
      sortable: true,
      sortValue: (row) => (row.lastPurchasedDate ? new Date(row.lastPurchasedDate).getTime() : 0),
      render: (row) => (
        <span className="whitespace-nowrap text-slate-500 dark:text-slate-400">
          {formatDate(row.lastPurchasedDate)}
        </span>
      ),
    },
    {
      key: 'action',
      label: 'Single Product Analytics',
      align: 'right',
      sortable: false,
      render: (row) => {
        const isSelected = activeProduct?.productId === row.productId;
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedProductIdState(row.productId);
              document
                .getElementById('single-product-deep-dive')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              isSelected
                ? 'bg-indigo-600 text-white'
                : 'border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
            }`}
          >
            {isSelected ? 'Analyzing' : 'Analyze SKU'}
          </button>
        );
      },
    },
  ];

  const unpurchasedColumns = [
    {
      key: 'name',
      label: 'Catalog Product (Not Bought Yet)',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <ProductThumb product={row} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {row.sku} • {row.category}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'unitPrice',
      label: 'List Price',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums">
          {formatCurrencyExact(row.unitPrice, currency)}
        </span>
      ),
    },
    {
      key: 'demandScore',
      label: 'Market Demand',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
          {row.demandScore}/100
        </span>
      ),
    },
    {
      key: 'demandTrend',
      label: 'Trend',
      sortable: true,
      render: (row) => <StatusBadge status={row.demandTrend} size="xs" />,
    },
  ];

  const singleProductOrderColumns = [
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
      key: 'orderDate',
      label: 'Order Date',
      sortable: true,
      sortValue: (row) => new Date(row.orderDate).getTime(),
      render: (row) => (
        <span className="whitespace-nowrap text-slate-600 dark:text-slate-300">
          {formatDate(row.orderDate, true)}
        </span>
      ),
    },
    {
      key: 'channel',
      label: 'Channel',
      sortable: true,
    },
    {
      key: 'quantity',
      label: 'Qty',
      align: 'right',
      sortable: true,
      render: (row) => <span className="font-bold tabular-nums">{row.quantity}</span>,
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
      key: 'discountAmount',
      label: 'Discount',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums text-amber-600 dark:text-amber-400">
          {row.discountAmount > 0 ? `-${formatCurrencyExact(row.discountAmount, currency)}` : '—'}
        </span>
      ),
    },
    {
      key: 'netAmount',
      label: 'Net Line Spend',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-bold tabular-nums text-slate-900 dark:text-white">
          {formatCurrencyExact(row.netAmount, currency)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} size="xs" />,
    },
  ];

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
      key: 'items',
      label: 'Products Ordered',
      sortable: false,
      render: (row) => (
        <div className="max-w-[280px] space-y-0.5">
          {row.items.slice(0, 2).map((it) => (
            <p key={it.productId} className="truncate text-xs text-slate-700 dark:text-slate-200">
              {it.quantity}× {it.productName}
            </p>
          ))}
          {row.items.length > 2 && (
            <p className="text-[11px] text-slate-400">+{row.items.length - 2} more items</p>
          )}
        </div>
      ),
    },
    {
      key: 'totalQuantity',
      label: 'Units',
      align: 'right',
      sortable: true,
      render: (row) => <span className="tabular-nums font-medium">{row.totalQuantity}</span>,
    },
    {
      key: 'grossAmount',
      label: 'Gross',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums text-slate-500 dark:text-slate-400">
          {formatCurrencyExact(row.grossAmount, currency)}
        </span>
      ),
    },
    {
      key: 'netAmount',
      label: 'Net Amount',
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
      {/* Top Quick Customer Search Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900/90">
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 transition hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Customers
        </button>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="hidden text-[11px] font-medium text-slate-500 sm:inline dark:text-slate-400">
            Switch Customer:
          </span>
          <GlobalSearchBar
            placeholder="Search another customer..."
            className="w-full sm:w-72"
          />
        </div>
      </div>

      {/* Customer Profile Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-start gap-4 min-w-0">
          <CustomerAvatar name={customer.name} size="lg" />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{customer.name}</h2>
              <StatusBadge status={customer.customerStatus} />
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {customer.segment}
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              {customer.company}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" /> {customer.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> {customer.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> {customer.city}, {customer.country}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              First order:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {formatDate(customer.firstOrderDate)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              Last order:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {formatDate(customer.lastOrderDate)}
              </strong>{' '}
              ({formatRelativeDays(customer.daysSinceLastOrder)})
            </span>
          </div>
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
            {purchasedProducts.length} distinct products bought • {unpurchasedProducts.length} cross-sell SKUs available
          </span>
        </div>
      </div>

      {/* Customer Behavioral KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KPICard
          title="Lifetime Spending"
          value={formatCurrency(customer.lifetimeSpending, currency)}
          subValue={`${formatCurrency(customer.totalSpending, currency)} in active range`}
          badgeText={`${customer.lifetimeOrders} lifetime orders`}
          icon={DollarSign}
          accentColor="indigo"
        />
        <KPICard
          title="Period Spending"
          value={formatCurrency(customer.totalSpending, currency)}
          growthPct={customer.spendingGrowthPct}
          comparisonLabel={`vs ${formatCurrency(customer.prevSpending, currency)} prev`}
          icon={ShoppingCart}
          accentColor="blue"
        />
        <KPICard
          title="Revenue Contribution"
          value={`${customer.lifetimeRevenueContributionPct}%`}
          subValue={`${customer.periodRevenueContributionPct}% of period revenue`}
          badgeText="Company share"
          icon={Percent}
          accentColor="emerald"
        />
        <KPICard
          title="Purchase Frequency"
          value={`${formatDecimal(customer.purchaseFrequencyPerMonth, 2)} / mo`}
          subValue={
            customer.avgDaysBetweenOrders
              ? `Avg ${Math.round(customer.avgDaysBetweenOrders)} days between orders`
              : 'Single or zero order history'
          }
          icon={Repeat}
          accentColor="violet"
        />
        <KPICard
          title="Lifetime Avg Order Value"
          value={formatCurrency(customer.lifetimeAOV, currency)}
          subValue={`${formatNumber(customer.lifetimeUnits)} total units purchased`}
          badgeText={`Period AOV ${formatCurrency(customer.averageOrderValue, currency)}`}
          icon={Package}
          accentColor="amber"
        />
      </div>

      {/* ALL PRODUCT LIST FOR THIS SINGLE CUSTOMER */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setProductListTab('purchased')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                productListTab === 'purchased'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              All Purchased Products ({purchasedProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setProductListTab('unpurchased')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                productListTab === 'unpurchased'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Cross-Sell Opportunities — Not Bought Yet ({unpurchasedProducts.length})
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any purchased product below to load its single-product analytics for {customer.name}.
          </p>
        </div>

        {productListTab === 'purchased' ? (
          <DataTable
            title={`Complete Product Portfolio — ${customer.name}`}
            subtitle="Every product bought by this customer across their order history. Click a row to analyze that single product."
            data={purchasedProducts}
            columns={purchasedColumns}
            defaultSortKey="spending"
            defaultSortDir="desc"
            initialPageSize={10}
            searchPlaceholder="Search product name, SKU, or category..."
            searchKeys={['productName', 'sku', 'category']}
            onRowClick={(row) => {
              setSelectedProductIdState(row.productId);
              document
                .getElementById('single-product-deep-dive')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            emptyTitle="No products purchased yet"
            emptyDescription="This account has not completed any product purchases yet. Check the Cross-Sell Opportunities tab to pitch starter products."
          />
        ) : (
          <DataTable
            title={`Growth & Cross-Sell Catalog for ${customer.name}`}
            subtitle="High-demand products this customer has not ordered yet — ranked by market demand score"
            data={unpurchasedProducts}
            columns={unpurchasedColumns}
            defaultSortKey="demandScore"
            defaultSortDir="desc"
            initialPageSize={10}
            searchPlaceholder="Search unpurchased products..."
            searchKeys={['name', 'sku', 'category']}
            onRowClick={(row) => navigate(`/products/${row.id}`)}
          />
        )}
      </div>

      {/* SINGLE-PRODUCT DEEP ANALYTICS FOR THIS CUSTOMER */}
      {activeProduct && (
        <section
          id="single-product-deep-dive"
          className="scroll-mt-20 space-y-5 rounded-2xl border-2 border-indigo-200/80 bg-gradient-to-br from-indigo-50/40 via-white to-white p-5 shadow-sm dark:border-indigo-500/30 dark:from-indigo-950/20 dark:via-slate-900 dark:to-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3.5 min-w-0">
              <ProductThumb product={activeProduct} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    Single Product Analytics
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {customer.name} × {activeProduct.sku}
                  </span>
                </div>
                <h3 className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">
                  {activeProduct.productName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeProduct.category} • Catalog List Price:{' '}
                  {formatCurrencyExact(activeProduct.catalogUnitPrice, currency)} • First bought{' '}
                  {formatDate(activeProduct.firstPurchasedDate)} • Last bought{' '}
                  {formatDate(activeProduct.lastPurchasedDate)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={activeProduct.productId}
                onChange={(e) => setSelectedProductIdState(e.target.value)}
                aria-label="Switch single product analysis"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {purchasedProducts.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.productName} ({p.quantity} units)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => navigate(`/products/${activeProduct.productId}`)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
              >
                <span>Global Product View</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 5 Customer × Single Product KPIs */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
            <KPICard
              title="Spend on This Product"
              value={formatCurrency(activeProduct.spending, currency)}
              subValue={`Gross ${formatCurrency(activeProduct.grossSpending, currency)}`}
              badgeText={`${activeProduct.shareOfCustomerSpendPct}% of wallet`}
              icon={DollarSign}
              accentColor="indigo"
            />
            <KPICard
              title="Total Units Bought"
              value={formatNumber(activeProduct.quantity)}
              subValue={`${formatDecimal(activeProduct.avgQtyPerOrder, 1)} avg units / order`}
              badgeText="Volume"
              icon={Package}
              accentColor="emerald"
            />
            <KPICard
              title="Orders with This SKU"
              value={formatNumber(activeProduct.orders)}
              subValue={`Out of ${customer.lifetimeOrders} total orders`}
              badgeText="Frequency"
              icon={ShoppingCart}
              accentColor="blue"
            />
            <KPICard
              title="Avg Net Price Paid"
              value={formatCurrencyExact(activeProduct.avgPricePaid, currency)}
              subValue={`List ${formatCurrencyExact(activeProduct.catalogUnitPrice, currency)}`}
              badgeText={`Disc. ${formatCurrency(activeProduct.discounts, currency)}`}
              icon={Tag}
              accentColor="amber"
            />
            <KPICard
              title="Customer Wallet Share"
              value={`${activeProduct.shareOfCustomerSpendPct}%`}
              subValue="Share of customer's lifetime spend"
              badgeText={activeProduct.category}
              icon={Layers}
              accentColor="violet"
            />
          </div>

          {/* Monthly Trend for THIS Product + Order Lines for THIS Product */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <ChartCard
              title={`${activeProduct.productName} — Monthly Trend for ${customer.name}`}
              subtitle="12-month buying pattern for this single product"
              className="lg:col-span-5"
              actions={
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {[
                    { id: 'spending', label: 'Spend' },
                    { id: 'quantity', label: 'Units' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSingleProdMetric(m.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                        singleProdMetric === m.id
                          ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activeProduct.monthlySeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="singleProdCustGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                    <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                      allowDecimals={false}
                      tickFormatter={(v) =>
                        singleProdMetric === 'spending'
                          ? formatCurrency(v, currency, true)
                          : formatNumber(v)
                      }
                    />
                    <Tooltip
                      content={
                        <CustomTooltip
                          valueType={singleProdMetric === 'spending' ? 'currency' : 'number'}
                        />
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey={singleProdMetric}
                      name={singleProdMetric === 'spending' ? 'Net Spend' : 'Units Bought'}
                      stroke="#4F46E5"
                      strokeWidth={2.3}
                      fill="url(#singleProdCustGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <div className="lg:col-span-7">
              <DataTable
                title={`Order-by-Order History for ${activeProduct.productName}`}
                subtitle={`${activeProduct.orderLines.length} orders where ${customer.name} purchased this SKU`}
                data={activeProduct.orderLines}
                columns={singleProductOrderColumns}
                defaultSortKey="orderDate"
                defaultSortDir="desc"
                initialPageSize={5}
                pageSizeOptions={[5, 10, 20]}
                hideSearch
              />
            </div>
          </div>
        </section>
      )}

      {/* Monthly Ordering Behavior + Category Spend Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="Overall Monthly Ordering Behavior (Last 12 Months)"
          subtitle="Total monthly spending across all products"
          className="lg:col-span-7"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyBehavior} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Bar dataKey="spending" name="Monthly Spend" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Category Spending Affinity"
          subtitle="How this customer's spend distributes across product categories"
          className="lg:col-span-5"
        >
          {categoryAffinity.length === 0 ? (
            <EmptyState title="No category spend" description="No completed orders yet." />
          ) : (
            <div className="space-y-3.5 pt-1">
              {categoryAffinity.map((cat) => {
                const pct =
                  customer.lifetimeSpending > 0
                    ? (cat.revenue / customer.lifetimeSpending) * 100
                    : 0;
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {cat.category}
                      </span>
                      <span className="tabular-nums text-slate-600 dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-white">
                          {formatCurrency(cat.revenue, currency)}
                        </strong>{' '}
                        ({pct.toFixed(1)}% • {cat.quantity} units)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ChartCard>
      </div>

      {/* Complete Customer Order History */}
      <DataTable
        title="Complete Order History"
        subtitle={`All ${orders.length} historical orders placed by ${customer.name}`}
        data={orders}
        columns={orderColumns}
        defaultSortKey="orderDate"
        defaultSortDir="desc"
        searchPlaceholder="Search order ID, product, or status..."
        searchKeys={[
          'id',
          'status',
          (row) => row.items.map((i) => i.productName).join(' '),
        ]}
      />
    </div>
  );
}
