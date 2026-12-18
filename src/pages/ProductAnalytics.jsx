import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Flame,
  Package,
  TrendingUp,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import { buildTimeBuckets, getBucketKeyForDate, getRecommendedGranularity } from '../utils/dateUtils';
import {
  formatCurrency,
  formatCurrencyExact,
  formatNumber,
  formatPercent,
} from '../utils/formatters';
import KPICard from '../components/common/KPICard';
import ChartCard from '../components/common/ChartCard';
import CustomTooltip from '../components/common/CustomTooltip';
import DataTable from '../components/common/DataTable';
import ProductThumb from '../components/common/ProductThumb';
import StatusBadge from '../components/common/StatusBadge';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';
import ProductPerformanceChart from '../components/charts/ProductPerformanceChart';

const RANKING_TABS = [
  { id: 'top_selling', label: 'Top 10 Best-Selling' },
  { id: 'bottom_selling', label: 'Bottom 10 Least-Selling' },
  { id: 'highest_revenue', label: 'Highest Revenue' },
  { id: 'highest_demand', label: 'Highest Demand' },
  { id: 'lowest_demand', label: 'Lowest Demand' },
  { id: 'never_sold', label: 'Never Sold' },
];

const LINE_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899'];

export default function ProductAnalytics() {
  const navigate = useNavigate();
  const { analytics, loading } = useAnalytics();
  const { dateWindow, resetFilter } = useDateFilter();
  const { settings } = useSettings();
  const { isDark } = useTheme();

  const [rankingTab, setRankingTab] = useState('top_selling');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Multi-product revenue over time for top 5 products
  const top5RevenueIds = useMemo(() => {
    const list = analytics?.products || [];
    return [...list].sort((a, b) => b.totalRevenue - a.totalRevenue).slice(0, 5);
  }, [analytics]);

  const productTrendSeries = useMemo(() => {
    if (!analytics || top5RevenueIds.length === 0) return [];
    const orders = analytics.currentOrders || [];
    const gran = getRecommendedGranularity(dateWindow.dayCount);
    const buckets = buildTimeBuckets(dateWindow.start, dateWindow.end, gran);
    const acc = new Map(
      buckets.map((b) => {
        const init = { label: b.label, fullLabel: b.fullLabel };
        top5RevenueIds.forEach((p) => {
          init[p.id] = 0;
        });
        return [b.key, init];
      })
    );

    const topSet = new Set(top5RevenueIds.map((p) => p.id));
    for (const o of orders) {
      if (o.status === 'Cancelled') continue;
      if (!settings.includePendingRevenue && o.status === 'Pending') continue;
      const key = getBucketKeyForDate(o.orderDate, gran);
      const slot = acc.get(key);
      if (!slot) continue;
      for (const item of o.items) {
        if (topSet.has(item.productId)) {
          slot[item.productId] = Math.round((slot[item.productId] + item.netAmount) * 100) / 100;
        }
      }
    }
    return buckets.map((b) => acc.get(b.key));
  }, [analytics, top5RevenueIds, dateWindow, settings.includePendingRevenue]);

  const products = analytics?.products || [];

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const currency = settings.currency;
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))];
  const statuses = ['All', 'Top Growth', 'Growing', 'Steady', 'Declining', 'Low Demand', 'Never Sold'];

  const neverSoldProducts = products.filter((p) => p.totalOrders === 0);
  const neverSoldEver = products.filter((p) => p.neverSoldEver);
  const highestDemandProduct = [...products].sort((a, b) => b.demandScore - a.demandScore)[0];
  const bestSeller = analytics.summary.bestSellingProduct;
  const highestRevenue = analytics.summary.highestRevenueProduct;

  const rankingList = (() => {
    switch (rankingTab) {
      case 'top_selling':
        return [...products]
          .filter((p) => p.totalQuantitySold > 0)
          .sort((a, b) => b.totalQuantitySold - a.totalQuantitySold)
          .slice(0, 10);
      case 'bottom_selling':
        return [...products]
          .filter((p) => p.totalQuantitySold > 0)
          .sort((a, b) => a.totalQuantitySold - b.totalQuantitySold)
          .slice(0, 10);
      case 'highest_revenue':
        return [...products]
          .filter((p) => p.totalRevenue > 0)
          .sort((a, b) => b.totalRevenue - a.totalRevenue)
          .slice(0, 10);
      case 'highest_demand':
        return [...products]
          .filter((p) => p.unitsDemanded > 0)
          .sort((a, b) => b.demandScore - a.demandScore || b.unitsDemanded - a.unitsDemanded)
          .slice(0, 10);
      case 'lowest_demand':
        return [...products]
          .filter((p) => p.unitsDemanded > 0)
          .sort((a, b) => a.demandScore - b.demandScore || a.unitsDemanded - b.unitsDemanded)
          .slice(0, 10);
      case 'never_sold':
        return products.filter((p) => p.totalOrders === 0 || p.neverSoldEver);
      default:
        return products.slice(0, 10);
    }
  })();

  const chartMetricConfig = (() => {
    if (rankingTab === 'highest_revenue') {
      return { metric: 'totalRevenue', label: 'Net Revenue', type: 'currency', color: '#4F46E5' };
    }
    if (rankingTab === 'highest_demand' || rankingTab === 'lowest_demand') {
      return { metric: 'unitsDemanded', label: 'Units Demanded', type: 'number', color: '#0EA5E9' };
    }
    return { metric: 'totalQuantitySold', label: 'Quantity Sold', type: 'number', color: '#10B981' };
  })();

  // Growth comparison top movers
  const growthComparisonData = [...products]
    .filter((p) => p.totalRevenue > 0 || p.prevRevenue > 0)
    .sort((a, b) => Math.abs(b.growthPct) - Math.abs(a.growthPct))
    .slice(0, 10)
    .map((p) => ({
      name: p.name.length > 17 ? p.name.slice(0, 15) + '…' : p.name,
      fullLabel: p.name,
      growthPct: p.growthPct,
    }));

  const tableData = products.filter((p) => {
    if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
    if (statusFilter !== 'All' && p.performanceStatus !== statusFilter) return false;
    return true;
  });

  const productColumns = [
    {
      key: 'name',
      label: 'Product',
      sortable: true,
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[210px]">
          <ProductThumb product={row} size="md" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{row.category}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'sku',
      label: 'SKU',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-[11px] font-medium text-slate-600 dark:text-slate-300">
          {row.sku}
        </span>
      ),
    },
    {
      key: 'totalQuantitySold',
      label: 'Qty Sold',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums">{formatNumber(row.totalQuantitySold)}</span>
      ),
    },
    {
      key: 'totalOrders',
      label: 'Total Orders',
      align: 'right',
      sortable: true,
      render: (row) => <span className="tabular-nums">{formatNumber(row.totalOrders)}</span>,
    },
    {
      key: 'totalRevenue',
      label: 'Total Revenue',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
          {formatCurrencyExact(row.totalRevenue, currency)}
        </span>
      ),
    },
    {
      key: 'averageSellingPrice',
      label: 'Avg Selling Price',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums text-slate-600 dark:text-slate-300">
          {formatCurrencyExact(row.averageSellingPrice, currency)}
        </span>
      ),
    },
    {
      key: 'growthPct',
      label: 'Growth %',
      align: 'right',
      sortable: true,
      render: (row) => {
        const pos = row.growthPct > 0;
        const neg = row.growthPct < 0;
        return (
            <span
              className={`font-semibold tabular-nums ${
                pos
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : neg
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {formatPercent(row.growthPct)}
            </span>
        );
      },
    },
    {
      key: 'performanceStatus',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.performanceStatus} />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KPICard
          title="Total Products"
          value={`${products.length}`}
          subValue={`${products.length - neverSoldProducts.length} active • ${neverSoldEver.length} never sold`}
          icon={Package}
          accentColor="indigo"
        />
        <KPICard
          title="Top Selling (Qty)"
          value={bestSeller ? `${formatNumber(bestSeller.totalQuantitySold)} units` : '0'}
          subValue={bestSeller?.name || 'No sales'}
          growthPct={bestSeller?.quantityGrowthPct}
          icon={Award}
          accentColor="emerald"
          onClick={bestSeller ? () => navigate(`/products/${bestSeller.id}`) : undefined}
        />
        <KPICard
          title="Top Revenue SKU"
          value={highestRevenue ? formatCurrency(highestRevenue.totalRevenue) : '₹0'}
          subValue={highestRevenue?.name || 'No revenue'}
          growthPct={highestRevenue?.growthPct}
          icon={TrendingUp}
          accentColor="blue"
          onClick={highestRevenue ? () => navigate(`/products/${highestRevenue.id}`) : undefined}
        />
        <KPICard
          title="Top Demand SKU"
          value={highestDemandProduct ? `${highestDemandProduct.demandScore}/100` : '0/100'}
          subValue={highestDemandProduct?.name || 'No demand'}
          growthPct={highestDemandProduct?.demandGrowthPct}
          icon={Flame}
          accentColor="amber"
          onClick={
            highestDemandProduct ? () => navigate(`/products/${highestDemandProduct.id}`) : undefined
          }
        />
      </div>

      {/* Interactive Product Ranking Explorer */}
      <ChartCard
        title="Product Rankings"
        actions={
          <div className="flex flex-wrap gap-1.5">
            {RANKING_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRankingTab(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  rankingTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      >
        {rankingTab === 'never_sold' ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {rankingList.length === 0 ? (
              <div className="col-span-full py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Every product in the catalog had at least one order during this period.
              </div>
            ) : (
              rankingList.map((p) => (
                <div
                  key={p.id}
                  onClick={() => navigate(`/products/${p.id}`)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-500/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ProductThumb product={p} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {p.sku} • List {formatCurrency(p.unitPrice, currency)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusBadge status={p.neverSoldEver ? 'Never Sold' : 'Low Demand'} size="xs" />
                    <p className="mt-1 text-[10px] text-slate-400">
                      {p.neverSoldEver ? '0 lifetime orders' : '0 in active window'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ProductPerformanceChart
                products={rankingList}
                metric={chartMetricConfig.metric}
                metricLabel={chartMetricConfig.label}
                valueType={chartMetricConfig.type}
                barColor={chartMetricConfig.color}
                height={Math.max(240, rankingList.length * 40)}
              />
            </div>
            <div className="space-y-1.5 lg:col-span-5">
              {rankingList.map((p, idx) => (
                <div
                  key={p.id}
                  onClick={() => navigate(`/products/${p.id}`)}
                  className="flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-slate-100 px-2.5 py-2 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 text-center text-[11px] font-bold tabular-nums text-slate-400">
                      #{idx + 1}
                    </span>
                    <ProductThumb product={p} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {p.name}
                      </p>
                      <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                        {p.totalOrders} orders • Demand {p.demandScore}/100
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {formatCurrency(p.totalRevenue, currency)}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {formatNumber(p.totalQuantitySold)} sold
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </ChartCard>

      {/* Product Performance Over Time & Growth Comparison */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ChartCard
          title="Top 5 Products Trend"
          className="xl:col-span-7"
        >
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={productTrendSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <Tooltip content={<CustomTooltip valueType="currency" />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="circle" iconSize={8} />
                {top5RevenueIds.map((p, idx) => (
                  <Line
                    key={p.id}
                    type="monotone"
                    dataKey={p.id}
                    name={p.name.length > 24 ? p.name.slice(0, 22) + '…' : p.name}
                    stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                    strokeWidth={2.2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Growth Comparison (%)"
          className="xl:col-span-5"
        >
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={growthComparisonData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
                <XAxis
                  type="number"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={136}
                  interval={0}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip valueType="percent" />} />
                <Bar dataKey="growthPct" name="Growth %" radius={[0, 5, 5, 0]} barSize={16}>
                  {growthComparisonData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.growthPct >= 0 ? '#10B981' : '#F43F5E'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Full Product Performance Table */}
      <DataTable
        title="All Products"
        data={tableData}
        columns={productColumns}
        defaultSortKey="totalRevenue"
        defaultSortDir="desc"
        searchPlaceholder="Search product or SKU..."
        searchKeys={['name', 'sku', 'category', 'performanceStatus']}
        onRowClick={(row) => navigate(`/products/${row.id}`)}
        onResetEmpty={() => {
          setCategoryFilter('All');
          setStatusFilter('All');
          resetFilter();
        }}
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by performance status"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Statuses' : s}
                </option>
              ))}
            </select>
          </div>
        }
      />
    </div>
  );
}
