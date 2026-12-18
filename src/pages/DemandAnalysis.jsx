import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  Info,
  PackageX,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { useTheme } from '../context/ThemeContext';
import { buildTimeSeriesWithComparison } from '../services/analyticsEngine';
import { formatDecimal, formatNumber, formatPercent } from '../utils/formatters';
import KPICard from '../components/common/KPICard';
import ChartCard from '../components/common/ChartCard';
import CustomTooltip from '../components/common/CustomTooltip';
import DataTable from '../components/common/DataTable';
import ProductThumb from '../components/common/ProductThumb';
import StatusBadge from '../components/common/StatusBadge';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';

const DEMAND_TABS = [
  { id: 'most', label: 'Most Demanded' },
  { id: 'least', label: 'Least Demanded' },
  { id: 'increasing', label: 'Increasing Demand' },
  { id: 'decreasing', label: 'Decreasing Demand' },
  { id: 'zero', label: 'Zero Orders' },
];

export default function DemandAnalysis() {
  const navigate = useNavigate();
  const { dataset, analytics, loading } = useAnalytics();
  const { dateWindow, resetFilter } = useDateFilter();
  const { isDark } = useTheme();

  const [demandTab, setDemandTab] = useState('most');

  const weeklyDemand = useMemo(() => {
    if (!dataset) return [];
    return buildTimeSeriesWithComparison(dataset.orders, dateWindow, 'weekly', true).series;
  }, [dataset, dateWindow]);

  const monthlyDemand = useMemo(() => {
    if (!dataset) return [];
    return buildTimeSeriesWithComparison(dataset.orders, dateWindow, 'monthly', true).series;
  }, [dataset, dateWindow]);

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const { products } = analytics;
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const totalUnitsDemanded = products.reduce((s, p) => s + p.unitsDemanded, 0);
  const totalPrevUnitsDemanded = products.reduce((s, p) => s + p.prevUnitsDemanded, 0);
  const overallDemandGrowth =
    totalPrevUnitsDemanded > 0
      ? ((totalUnitsDemanded - totalPrevUnitsDemanded) / totalPrevUnitsDemanded) * 100
      : 0;

  const mostDemanded = [...products]
    .filter((p) => p.unitsDemanded > 0)
    .sort((a, b) => b.demandScore - a.demandScore || b.unitsDemanded - a.unitsDemanded);

  const leastDemanded = [...products]
    .filter((p) => p.unitsDemanded > 0)
    .sort((a, b) => a.demandScore - b.demandScore || a.unitsDemanded - b.unitsDemanded);

  const increasingDemand = [...products]
    .filter((p) => p.unitsDemanded > 0 && p.demandGrowthPct > 5)
    .sort((a, b) => b.demandGrowthPct - a.demandGrowthPct);

  const decreasingDemand = [...products]
    .filter((p) => p.demandGrowthPct < -5 && (p.unitsDemanded > 0 || p.prevUnitsDemanded > 0))
    .sort((a, b) => a.demandGrowthPct - b.demandGrowthPct);

  const zeroOrderProducts = products.filter((p) => p.unitsDemanded === 0);

  const tabProducts = (() => {
    switch (demandTab) {
      case 'most':
        return mostDemanded.slice(0, 10);
      case 'least':
        return leastDemanded.slice(0, 10);
      case 'increasing':
        return increasingDemand.slice(0, 10);
      case 'decreasing':
        return decreasingDemand.slice(0, 10);
      case 'zero':
        return zeroOrderProducts;
      default:
        return mostDemanded.slice(0, 10);
    }
  })();

  const topDemanded = mostDemanded[0];
  const topRising = increasingDemand[0];
  const topFalling = decreasingDemand[0];

  const demandColumns = [
    {
      key: 'name',
      label: 'Product',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <ProductThumb product={row} size="md" />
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
      key: 'unitsDemanded',
      label: 'Units Demanded',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
          {formatNumber(row.unitsDemanded)}
        </span>
      ),
    },
    {
      key: 'demandOrderFrequency',
      label: 'Order Frequency',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums">{formatNumber(row.demandOrderFrequency)} orders</span>
      ),
    },
    {
      key: 'demandCustomers',
      label: 'Unique Buyers',
      align: 'right',
      sortable: true,
      render: (row) => <span className="tabular-nums">{formatNumber(row.demandCustomers)}</span>,
    },
    {
      key: 'demandVelocityPerWeek',
      label: 'Velocity / Wk',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums text-slate-600 dark:text-slate-300">
          {formatDecimal(row.demandVelocityPerWeek, 1)} u/wk
        </span>
      ),
    },
    {
      key: 'demandGrowthPct',
      label: 'Demand Momentum',
      align: 'right',
      sortable: true,
      render: (row) => {
        const pos = row.demandGrowthPct > 0;
        const neg = row.demandGrowthPct < 0;
        return (
          <span
            className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${
              pos
                ? 'text-emerald-600 dark:text-emerald-400'
                : neg
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-500'
            }`}
          >
            {pos && <ArrowUpRight className="h-3.5 w-3.5" />}
            {neg && <ArrowDownRight className="h-3.5 w-3.5" />}
            {formatPercent(row.demandGrowthPct)}
          </span>
        );
      },
    },
    {
      key: 'demandScore',
      label: 'Demand Index',
      align: 'right',
      sortable: true,
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
              style={{ width: `${row.demandScore}%` }}
            />
          </div>
          <span className="w-7 text-right font-bold tabular-nums">{row.demandScore}</span>
        </div>
      ),
    },
    {
      key: 'demandTrend',
      label: 'Trend Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.demandTrend} />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Methodology Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-3 text-xs dark:border-indigo-500/25 dark:bg-indigo-500/10">
        <div className="flex items-center gap-2.5 text-indigo-900 dark:text-indigo-200">
          <Info className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>
            <strong>Quantity & Frequency Demand Model:</strong> Demand Score (0–100) is computed strictly from{' '}
            <strong>order unit quantities (55%)</strong> and <strong>distinct order frequency (45%)</strong>{' '}
            across non-cancelled orders — independent of unit price or revenue.
          </span>
        </div>
      </div>

      {/* Demand KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KPICard
          title="Total Units Demanded"
          value={formatNumber(totalUnitsDemanded)}
          growthPct={overallDemandGrowth}
          comparisonLabel={`vs ${formatNumber(totalPrevUnitsDemanded)} units prev`}
          icon={Activity}
          accentColor="indigo"
        />
        <KPICard
          title="Most Demanded SKU"
          value={topDemanded ? `${topDemanded.demandScore}/100` : '0'}
          subValue={topDemanded?.name || 'No demand'}
          comparisonLabel={
            topDemanded
              ? `${topDemanded.unitsDemanded} units • ${topDemanded.demandOrderFrequency} orders`
              : undefined
          }
          icon={Flame}
          accentColor="amber"
          onClick={topDemanded ? () => navigate(`/products/${topDemanded.id}`) : undefined}
        />
        <KPICard
          title="Fastest Rising Demand"
          value={topRising ? formatPercent(topRising.demandGrowthPct) : '0.0%'}
          subValue={topRising?.name || 'None surging'}
          comparisonLabel={`${increasingDemand.length} increasing SKUs`}
          icon={TrendingUp}
          accentColor="emerald"
          onClick={topRising ? () => navigate(`/products/${topRising.id}`) : undefined}
        />
        <KPICard
          title="Sharpest Decline"
          value={topFalling ? formatPercent(topFalling.demandGrowthPct) : '0.0%'}
          subValue={topFalling?.name || 'None declining'}
          comparisonLabel={`${decreasingDemand.length} decreasing SKUs`}
          icon={TrendingDown}
          accentColor="rose"
          onClick={topFalling ? () => navigate(`/products/${topFalling.id}`) : undefined}
        />
        <KPICard
          title="Zero-Order Products"
          value={formatNumber(zeroOrderProducts.length)}
          subValue={`${products.filter((p) => p.neverSoldEver).length} never sold ever`}
          badgeText="Zero demand"
          icon={PackageX}
          accentColor="sky"
          onClick={() => setDemandTab('zero')}
        />
      </div>

      {/* Interactive Demand Segments (Most, Least, Increasing, Decreasing, Zero) */}
      <ChartCard
        title="Product Demand Intelligence"
        subtitle="Ranked by real unit quantities & order frequency momentum"
        actions={
          <div className="flex flex-wrap gap-1.5">
            {DEMAND_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDemandTab(t.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  demandTab === t.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      >
        {tabProducts.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            No products fall into the "{DEMAND_TABS.find((t) => t.id === demandTab)?.label}" category for this date window.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {tabProducts.map((p, idx) => (
              <div
                key={p.id}
                onClick={() => navigate(`/products/${p.id}`)}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-5 text-center text-xs font-bold tabular-nums text-slate-400">
                    #{idx + 1}
                  </span>
                  <ProductThumb product={p} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {p.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {p.unitsDemanded} units • {p.demandOrderFrequency} orders • Score {p.demandScore}/100
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      p.demandGrowthPct >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatPercent(p.demandGrowthPct)}
                  </span>
                  <StatusBadge status={p.demandTrend} size="xs" />
                </div>
              </div>
            ))}
          </div>
        )}
      </ChartCard>

      {/* Weekly, Monthly & Customer Demand Trends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          title="Weekly Demand Comparison"
          subtitle="Current vs prior equivalent period units demanded"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyDemand} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={38} allowDecimals={false} />
                <Tooltip content={<CustomTooltip valueType="number" />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" iconSize={8} />
                <Bar dataKey="unitsDemanded" name="Current Units" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="prevUnitsDemanded" name="Previous Units" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Monthly Demand Comparison"
          subtitle="Monthly unit volume & order frequency"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyDemand} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={38} allowDecimals={false} />
                <Tooltip content={<CustomTooltip valueType="number" />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" iconSize={8} />
                <Bar dataKey="unitsDemanded" name="Units Demanded" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="demandOrders" name="Order Frequency" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Customer Demand Trends"
          subtitle="Unique active buyers vs order count weekly"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyDemand} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="custDemGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={38} allowDecimals={false} />
                <Tooltip content={<CustomTooltip valueType="number" />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" iconSize={8} />
                <Area
                  type="monotone"
                  dataKey="uniqueCustomers"
                  name="Unique Buyers"
                  stroke="#8B5CF6"
                  strokeWidth={2.2}
                  fill="url(#custDemGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="demandOrders"
                  name="Orders Placed"
                  stroke="#0EA5E9"
                  strokeWidth={2}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Complete Demand Ranking Table */}
      <DataTable
        title="Complete Product Demand Matrix"
        subtitle="Sortable demand velocity, order frequency, and momentum across all catalog SKUs"
        data={products}
        columns={demandColumns}
        defaultSortKey="demandScore"
        defaultSortDir="desc"
        searchPlaceholder="Search product or SKU..."
        searchKeys={['name', 'sku', 'category', 'demandTrend']}
        onRowClick={(row) => navigate(`/products/${row.id}`)}
        onResetEmpty={resetFilter}
      />
    </div>
  );
}
