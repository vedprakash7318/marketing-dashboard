import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { formatPercent } from '../../utils/formatters';

export default function KPICard({
  title,
  value,
  subValue,
  growthPct,
  comparisonLabel,
  icon: Icon,
  accentColor = 'indigo',
  sparklineData = [],
  sparklineKey = 'netRevenue',
  inverseGrowth = false,
  onClick,
  badgeText,
  delay = 0,
}) {
  const hasGrowth = growthPct !== undefined && growthPct !== null && !Number.isNaN(growthPct);
  const isPositive = hasGrowth && growthPct > 0.05;
  const isNegative = hasGrowth && growthPct < -0.05;

  const goodChange = inverseGrowth ? isNegative : isPositive;
  const badChange = inverseGrowth ? isPositive : isNegative;

  const trendClasses = goodChange
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
    : badChange
      ? 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25'
      : 'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/40';

  const iconPalette = {
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
  };

  const strokePalette = {
    indigo: '#4F46E5',
    blue: '#2563EB',
    emerald: '#10B981',
    amber: '#F59E0B',
    violet: '#7C3AED',
    sky: '#0EA5E9',
    rose: '#F43F5E',
  };

  const strokeColor = strokePalette[accentColor] || '#4F46E5';
  const gradientId = `kpi-grad-${title.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}-${accentColor}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay }}
      onClick={onClick}
      className={`print-card group relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs transition-all duration-200 dark:border-slate-800/90 dark:bg-slate-900/90 ${
        onClick
          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-500/40'
          : 'hover:shadow-sm'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <h4 className="truncate text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
              {value}
            </h4>
          </div>
          {subValue && (
            <p className="mt-1 truncate text-xs font-medium text-slate-600 dark:text-slate-300">
              {subValue}
            </p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
              iconPalette[accentColor] || iconPalette.indigo
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div className="min-w-0 space-y-1">
          {hasGrowth ? (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset tabular-nums ${trendClasses}`}
            >
              {isPositive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : isNegative ? (
                <ArrowDownRight className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              {formatPercent(growthPct)}
            </span>
          ) : badgeText ? (
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25">
              {badgeText}
            </span>
          ) : null}
          {comparisonLabel && (
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {comparisonLabel}
            </p>
          )}
        </div>

        {sparklineData && sparklineData.length > 1 && (
          <div className="h-10 w-24 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparklineData} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={strokeColor} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey={sparklineKey}
                  stroke={strokeColor}
                  strokeWidth={2}
                  fill={`url(#${gradientId})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </motion.div>
  );
}
