import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Repeat,
  SlidersHorizontal,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useDateFilter } from '../context/FilterContext';
import { useSettings } from '../context/SettingsContext';
import {
  formatCurrency,
  formatCurrencyExact,
  formatDate,
  formatNumber,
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
  { id: 'all', label: 'All' },
  { id: 'top_spending', label: 'Top Spending' },
  { id: 'top_orders', label: 'Top Orders' },
  { id: 'most_frequent', label: 'Most Frequent' },
  { id: 'highest_aov', label: 'Highest Avg' },
  { id: 'new', label: 'New' },
  { id: 'returning', label: 'Returning' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Inactive' },
  { id: 'not_recent', label: 'Not Recent' },
  { id: 'never', label: 'Never Ordered' },
];

export default function CustomerAnalytics() {
  const navigate = useNavigate();
  const { analytics, loading, getTimeSeries } = useAnalytics();
  const { resetFilter } = useDateFilter();
  const { settings, updateSettings } = useSettings();

  const [cohortTab, setCohortTab] = useState('all');

  if (loading || !analytics) {
    return <DashboardSkeleton />;
  }

  const { summary, customers } = analytics;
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

  const customerColumns = [
    {
      key: 'name',
      label: 'Customer',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2.5 min-w-[180px]">
          <CustomerAvatar name={row.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {row.company} • {row.city}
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
      label: 'Orders',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
          {row.totalOrders}
        </span>
      ),
    },
    {
      key: 'totalProductsPurchased',
      label: 'Items',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums">{formatNumber(row.totalProductsPurchased)}</span>
      ),
    },
    {
      key: 'totalSpending',
      label: 'Spending',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-bold tabular-nums text-slate-900 dark:text-white">
          {formatCurrencyExact(row.totalSpending)}
        </span>
      ),
    },
    {
      key: 'averageOrderValue',
      label: 'Avg Order',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums text-slate-600 dark:text-slate-300">
          {formatCurrency(row.averageOrderValue)}
        </span>
      ),
    },
    {
      key: 'lastOrderDate',
      label: 'Last Order',
      sortable: true,
      sortValue: (row) => (row.lastOrderDate ? new Date(row.lastOrderDate).getTime() : 0),
      render: (row) => (
        <span className="whitespace-nowrap text-slate-500 dark:text-slate-400">
          {formatDate(row.lastOrderDate)}
        </span>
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
    <div className="space-y-4">
      {/* 6 KPI Cards — Click to Filter */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <KPICard
          title="Total"
          value={formatNumber(summary.totalCustomers)}
          growthPct={summary.totalCustomersGrowthPct}
          icon={Users}
          accentColor="indigo"
          onClick={() => setCohortTab('all')}
        />
        <KPICard
          title="Active"
          value={formatNumber(summary.activeCustomers)}
          growthPct={summary.activeCustomersGrowthPct}
          icon={UserCheck}
          accentColor="emerald"
          onClick={() => setCohortTab('active')}
        />
        <KPICard
          title="New"
          value={formatNumber(summary.newCustomersInPeriod)}
          icon={UserPlus}
          accentColor="blue"
          onClick={() => setCohortTab('new')}
        />
        <KPICard
          title="Returning"
          value={formatNumber(summary.returningCustomersInPeriod)}
          icon={Repeat}
          accentColor="sky"
          onClick={() => setCohortTab('returning')}
        />
        <KPICard
          title="Inactive"
          value={formatNumber(summary.inactiveCustomers)}
          icon={UserMinus}
          accentColor="amber"
          onClick={() => setCohortTab('inactive')}
        />
        <KPICard
          title="Never Ordered"
          value={formatNumber(summary.neverOrderedCustomers)}
          icon={UserX}
          accentColor="rose"
          onClick={() => setCohortTab('never')}
        />
      </div>

      {/* ONE Unified Searchable Customer Directory */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {COHORT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCohortTab(tab.id)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                  cohortTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900">
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-500" />
            <span className="text-slate-500 dark:text-slate-400">Inactive:</span>
            {[30, 60, 90, 120, 180].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => updateSettings({ inactivityDays: days })}
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition ${
                  settings.inactivityDays === days
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>

        <DataTable
          title="Customers"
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
          searchPlaceholder="Search name, company, city, phone..."
          searchKeys={['name', 'company', 'email', 'phone', 'city', 'customerStatus']}
          onRowClick={(row) => navigate(`/customers/${row.id}`)}
          onResetEmpty={() => {
            setCohortTab('all');
            resetFilter();
          }}
        />
      </div>

      {/* Visual Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard title="New vs Returning" className="lg:col-span-8">
          <CustomerAnalyticsChart data={tsSeries} height={260} />
        </ChartCard>

        <ChartCard title="Active vs Inactive" className="lg:col-span-4">
          <ActiveInactiveDonut
            active={summary.activeCustomers}
            inactive={summary.inactiveCustomers}
            neverOrdered={summary.neverOrderedCustomers}
          />
        </ChartCard>
      </div>
    </div>
  );
}
