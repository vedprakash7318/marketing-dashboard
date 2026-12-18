import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Crown,
  Repeat,
  Search,
  SlidersHorizontal,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { useSettings } from '../context/SettingsContext';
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
import DataTable from '../components/common/DataTable';
import CustomerAvatar from '../components/common/CustomerAvatar';
import StatusBadge from '../components/common/StatusBadge';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';
import CustomerAnalyticsChart, {
  ActiveInactiveDonut,
} from '../components/charts/CustomerAnalyticsChart';

const COHORT_TABS = [
  { id: 'all', label: 'All Customers' },
  { id: 'top_spending', label: 'Top by Spending' },
  { id: 'top_orders', label: 'Top by Orders' },
  { id: 'most_frequent', label: 'Most Frequent' },
  { id: 'highest_aov', label: 'Highest AOV' },
  { id: 'new', label: 'New' },
  { id: 'returning', label: 'Returning' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Inactive' },
  { id: 'not_recent', label: 'Not Ordered Recently' },
  { id: 'never', label: 'Never Ordered' },
];

export default function CustomerAnalytics() {
  const navigate = useNavigate();
  const { analytics, loading, getTimeSeries } = useAnalytics();
  const { resetFilter } = useDateFilter();
  const { settings, updateSettings } = useSettings();

  const [cohortTab, setCohortTab] = useState('all');
  const [quickQuery, setQuickQuery] = useState('');

  const quickMatches = useMemo(() => {
    const customersList = analytics?.customers || [];
    const q = quickQuery.trim().toLowerCase();
    if (!q) {
      return [...customersList]
        .sort((a, b) => b.lifetimeSpending - a.lifetimeSpending)
        .slice(0, 6);
    }
    return customersList
      .filter((c) =>
        [c.name, c.company, c.email, c.phone, c.city, c.country, c.id]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .sort((a, b) => b.lifetimeSpending - a.lifetimeSpending)
      .slice(0, 8);
  }, [analytics, quickQuery]);

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const { summary, customers } = analytics;
  const currency = settings.currency;
  const tsSeries = getTimeSeries('auto').series;

  const filteredCustomers = (() => {
    switch (cohortTab) {
      case 'top_spending':
        return [...customers]
          .filter((c) => c.totalSpending > 0)
          .sort((a, b) => b.totalSpending - a.totalSpending);
      case 'top_orders':
        return [...customers]
          .filter((c) => c.totalOrders > 0)
          .sort((a, b) => b.totalOrders - a.totalOrders || b.totalSpending - a.totalSpending);
      case 'most_frequent':
        return [...customers]
          .filter((c) => !c.neverOrdered)
          .sort((a, b) => b.purchaseFrequencyPerMonth - a.purchaseFrequencyPerMonth);
      case 'highest_aov':
        return [...customers]
          .filter((c) => c.averageOrderValue > 0)
          .sort((a, b) => b.averageOrderValue - a.averageOrderValue);
      case 'new':
        return customers.filter((c) => c.isNewInPeriod);
      case 'returning':
        return customers.filter((c) => c.isReturningInPeriod);
      case 'active':
        return customers.filter((c) => c.isActive);
      case 'inactive':
        return customers.filter((c) => c.isInactive);
      case 'not_recent':
        return customers
          .filter((c) => c.notOrderedRecently)
          .sort((a, b) => (b.daysSinceLastOrder || 0) - (a.daysSinceLastOrder || 0));
      case 'never':
        return customers.filter((c) => c.neverOrdered);
      default:
        return customers;
    }
  })();

  const topSpenders = [...customers]
    .filter((c) => c.totalSpending > 0)
    .sort((a, b) => b.totalSpending - a.totalSpending)
    .slice(0, 5);

  const mostFrequent = [...customers]
    .filter((c) => c.lifetimeOrders >= 2)
    .sort((a, b) => b.purchaseFrequencyPerMonth - a.purchaseFrequencyPerMonth)
    .slice(0, 5);

  const highestAOVList = [...customers]
    .filter((c) => c.averageOrderValue > 0)
    .sort((a, b) => b.averageOrderValue - a.averageOrderValue)
    .slice(0, 5);

  const customerColumns = [
    {
      key: 'name',
      label: 'Customer Name',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[190px]">
          <CustomerAvatar name={row.name} size="md" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {row.company} • {row.segment}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.email}</span>
      ),
    },
    {
      key: 'phone',
      label: 'Phone',
      sortable: false,
      render: (row) => (
        <span className="whitespace-nowrap font-mono text-[11px] text-slate-500 dark:text-slate-400">
          {row.phone}
        </span>
      ),
    },
    {
      key: 'totalOrders',
      label: 'Total Orders',
      align: 'right',
      sortable: true,
      render: (row) => (
        <div className="tabular-nums">
          <span className="font-semibold text-slate-900 dark:text-white">{row.totalOrders}</span>
          <span className="block text-[10px] text-slate-400">
            {row.lifetimeOrders} lifetime
          </span>
        </div>
      ),
    },
    {
      key: 'totalProductsPurchased',
      label: 'Products Purchased',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums">{formatNumber(row.totalProductsPurchased)}</span>
      ),
    },
    {
      key: 'totalSpending',
      label: 'Total Spending',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
          {formatCurrencyExact(row.totalSpending, currency)}
        </span>
      ),
    },
    {
      key: 'averageOrderValue',
      label: 'Avg Order Value',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums text-slate-600 dark:text-slate-300">
          {formatCurrencyExact(row.averageOrderValue, currency)}
        </span>
      ),
    },
    {
      key: 'lastOrderDate',
      label: 'Last Order Date',
      sortable: true,
      sortValue: (row) => (row.lastOrderDate ? new Date(row.lastOrderDate).getTime() : 0),
      render: (row) => (
        <div className="whitespace-nowrap">
          <span className="block text-slate-700 dark:text-slate-200">
            {formatDate(row.lastOrderDate)}
          </span>
          <span className="text-[10px] text-slate-400">
            {formatRelativeDays(row.daysSinceLastOrder)}
          </span>
        </div>
      ),
    },
    {
      key: 'customerStatus',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.customerStatus} />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Fast Customer-Wise Search System */}
      <div className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Customer-Wise Search & Instant Account Explorer
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Search any customer by name, company, city, phone, or email to open their full product list & per-product analytics.
            </p>
          </div>
          <div className="relative w-full lg:w-96">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500" />
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Type name, company, city (e.g. Rajesh, Mumbai, Patel)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
            />
            {quickQuery && (
              <button
                type="button"
                onClick={() => setQuickQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {quickMatches.length === 0 ? (
            <p className="col-span-full py-4 text-center text-xs text-slate-500 dark:text-slate-400">
              No customers match "{quickQuery}". Try searching by first name, city, or company.
            </p>
          ) : (
            quickMatches.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/customers/${c.id}`)}
                className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CustomerAvatar name={c.name} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {c.name}
                      </p>
                      <StatusBadge status={c.customerStatus} size="xs" />
                    </div>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {c.company} • {c.city}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right tabular-nums">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {formatCurrency(c.lifetimeSpending, currency, true)}
                    </p>
                    <p className="text-[10px] text-slate-400">{c.lifetimeOrders} orders</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Configurable Inactivity Threshold Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-3 text-xs dark:border-indigo-500/25 dark:bg-indigo-500/10">
        <div className="flex items-center gap-2.5 text-indigo-900 dark:text-indigo-200">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>
            <strong>Configurable Inactivity Rule:</strong> Customers with no valid orders in the past{' '}
            <strong>{settings.inactivityDays} days</strong> are classified as <strong>Inactive</strong>.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
            Inactivity threshold:
          </span>
          {[30, 60, 90, 120, 180].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => updateSettings({ inactivityDays: days })}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                settings.inactivityDays === days
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-white text-slate-700 hover:bg-indigo-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      {/* Customer KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KPICard
          title="Total Customers"
          value={formatNumber(summary.totalCustomers)}
          growthPct={summary.totalCustomersGrowthPct}
          comparisonLabel="Registered accounts"
          icon={Users}
          accentColor="indigo"
        />
        <KPICard
          title="Active Customers"
          value={formatNumber(summary.activeCustomers)}
          growthPct={summary.activeCustomersGrowthPct}
          comparisonLabel={`Ordered <= ${settings.inactivityDays}d`}
          icon={UserCheck}
          accentColor="emerald"
          onClick={() => setCohortTab('active')}
        />
        <KPICard
          title="New Customers"
          value={formatNumber(summary.newCustomersInPeriod)}
          subValue="First order in period"
          badgeText="Acquisition"
          icon={UserPlus}
          accentColor="blue"
          onClick={() => setCohortTab('new')}
        />
        <KPICard
          title="Returning Customers"
          value={formatNumber(summary.returningCustomersInPeriod)}
          subValue="Repeat buyers in period"
          badgeText="Retention"
          icon={Repeat}
          accentColor="sky"
          onClick={() => setCohortTab('returning')}
        />
        <KPICard
          title="Inactive Customers"
          value={formatNumber(summary.inactiveCustomers)}
          subValue={`>${settings.inactivityDays}d since last order`}
          badgeText={`${summary.notOrderedRecentlyCustomers} not recent`}
          icon={UserMinus}
          accentColor="amber"
          onClick={() => setCohortTab('inactive')}
        />
        <KPICard
          title="Never Ordered"
          value={formatNumber(summary.neverOrderedCustomers)}
          subValue="0 orders across history"
          badgeText="Zero conversion"
          icon={UserX}
          accentColor="rose"
          onClick={() => setCohortTab('never')}
        />
      </div>

      {/* Charts: New vs Returning + Active vs Inactive */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="New vs Returning Customer Activity"
          subtitle="Unique customers ordering over time"
          className="lg:col-span-7"
        >
          <CustomerAnalyticsChart data={tsSeries} height={265} />
        </ChartCard>

        <ChartCard
          title="Customer Activity Segmentation"
          subtitle={`Active (<=${settings.inactivityDays}d), Inactive (>${settings.inactivityDays}d), and Never Ordered`}
          className="lg:col-span-5"
        >
          <ActiveInactiveDonut
            active={summary.activeCustomers}
            inactive={summary.inactiveCustomers}
            neverOrdered={summary.neverOrderedCustomers}
          />
        </ChartCard>
      </div>

      {/* Behavioral Leaderboards (Top Spending, Most Frequent, Highest AOV) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          title="Top Customers by Spending"
          subtitle="Highest net spend in active date range"
          actions={<Crown className="h-4 w-4 text-amber-500" />}
        >
          <div className="space-y-2.5">
            {topSpenders.map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/customers/${c.id}`)}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CustomerAvatar name={c.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {c.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {c.totalOrders} orders • {c.revenueContributionPct}% share
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(c.totalSpending, currency)}
                </span>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Most Frequently Ordering"
          subtitle="Highest monthly purchase cadence"
          actions={<Repeat className="h-4 w-4 text-indigo-500" />}
        >
          <div className="space-y-2.5">
            {mostFrequent.map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/customers/${c.id}`)}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CustomerAvatar name={c.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {c.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {c.lifetimeOrders} lifetime orders
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {formatDecimal(c.purchaseFrequencyPerMonth, 2)} / mo
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {c.avgDaysBetweenOrders ? `~${Math.round(c.avgDaysBetweenOrders)}d gap` : '—'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Highest Average Order Value"
          subtitle="Top accounts by per-order basket size"
          actions={<Clock className="h-4 w-4 text-emerald-500" />}
        >
          <div className="space-y-2.5">
            {highestAOVList.map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/customers/${c.id}`)}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CustomerAvatar name={c.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {c.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {c.company} • {c.totalOrders} orders
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(c.averageOrderValue, currency)}
                </span>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* Cohort Filter Pills + Customer Performance Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {COHORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCohortTab(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                cohortTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <DataTable
          title={`Customer Directory — ${COHORT_TABS.find((t) => t.id === cohortTab)?.label}`}
          subtitle="Click any customer row to inspect complete ordering history, monthly behavior & purchased products"
          data={filteredCustomers}
          columns={customerColumns}
          defaultSortKey={
            cohortTab === 'top_orders'
              ? 'totalOrders'
              : cohortTab === 'highest_aov'
                ? 'averageOrderValue'
                : 'totalSpending'
          }
          defaultSortDir="desc"
          searchPlaceholder="Search customer name, company, email, phone..."
          searchKeys={['name', 'company', 'email', 'phone', 'segment', 'customerStatus']}
          onRowClick={(row) => navigate(`/customers/${row.id}`)}
          onResetEmpty={() => {
            setCohortTab('all');
            resetFilter();
          }}
        />
      </div>
    </div>
  );
}
