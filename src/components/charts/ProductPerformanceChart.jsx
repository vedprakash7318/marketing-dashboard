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
import { formatCurrency, formatNumber } from '../../utils/formatters';
import CustomTooltip from '../common/CustomTooltip';

const COLORS = ['#4F46E5', '#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

export function CategoryDistributionPie({ data = [], dataKey = 'revenue' }) {
  const total = data.reduce((s, d) => s + Number(d[dataKey] || 0), 0);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="h-[160px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey={dataKey}
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={68}
              paddingAngle={2.5}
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

      <div className="space-y-1.5">
        {data.map((entry, idx) => {
          const val = Number(entry[dataKey] || 0);
          const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
          return (
            <div key={entry.category || entry.name} className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                />
                <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                  {entry.category || entry.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 tabular-nums">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {dataKey === 'revenue' || dataKey === 'grossRevenue'
                    ? formatCurrency(val, 'INR', true)
                    : formatNumber(val)}
                </span>
                <span className="w-10 text-right text-[11px] text-slate-500 dark:text-slate-400">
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
  height,
  barColor = '#4F46E5',
}) {
  const { isDark } = useTheme();

  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const chartData = products.map((p) => ({
    ...p,
    shortName: p.name.length > 20 ? p.name.slice(0, 18) + '…' : p.name,
    fullLabel: `${p.name} (${p.sku})`,
  }));

  const computedHeight = height || Math.max(220, chartData.length * 32);

  return (
    <div style={{ width: '100%', height: computedHeight }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
          <XAxis
            type="number"
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) =>
              valueType === 'currency'
                ? formatCurrency(v, 'INR', true)
                : formatNumber(v, true)
            }
          />
          <YAxis
            type="category"
            dataKey="shortName"
            width={142}
            interval={0}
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
