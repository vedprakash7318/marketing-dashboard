import {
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
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import CustomTooltip from '../common/CustomTooltip';

const COLORS = ['#4F46E5', '#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6'];

export function CategoryDistributionPie({ data = [], dataKey = 'revenue' }) {
  const { settings } = useSettings();

  const total = data.reduce((s, d) => s + Number(d[dataKey] || 0), 0);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="h-[230px] w-full sm:w-1/2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey={dataKey}
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={86}
              paddingAngle={3}
            >
              {data.map((_, idx) => (
                <Cell key={idx} fill={COLORS[idx % COLORS.length]} stroke="none" />
              ))}
            </Pie>
            <Tooltip
              content={
                <CustomTooltip
                  valueType={dataKey === 'revenue' || dataKey === 'grossRevenue' ? 'currency' : 'number'}
                />
              }
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="flex-1 space-y-2.5">
        {data.map((entry, idx) => {
          const val = Number(entry[dataKey] || 0);
          const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
          return (
            <div key={entry.category || entry.name} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                />
                <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                  {entry.category || entry.name}
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {dataKey === 'revenue' || dataKey === 'grossRevenue'
                    ? formatCurrency(val, settings.currency, true)
                    : formatNumber(val)}
                </span>
                <span className="w-11 text-right text-[11px] text-slate-500 dark:text-slate-400">
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ProductPerformanceChart({
  products = [],
  metric = 'totalRevenue',
  metricLabel = 'Net Revenue',
  valueType = 'currency',
  height = 310,
  barColor = '#4F46E5',
}) {
  const { isDark } = useTheme();
  const { settings } = useSettings();

  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const chartData = products.map((p) => ({
    ...p,
    shortName: p.name.length > 22 ? p.name.slice(0, 20) + '…' : p.name,
    fullLabel: `${p.name} (${p.sku})`,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
          <XAxis
            type="number"
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) =>
              valueType === 'currency'
                ? formatCurrency(v, settings.currency, true)
                : formatNumber(v, true)
            }
          />
          <YAxis
            type="category"
            dataKey="shortName"
            width={150}
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip valueType={valueType} />} />
          <Bar
            dataKey={metric}
            name={metricLabel}
            fill={barColor}
            radius={[0, 6, 6, 0]}
            barSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
