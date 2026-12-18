import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency } from '../../utils/formatters';
import CustomTooltip from '../common/CustomTooltip';

export default function RevenueChart({
  data = [],
  showComparison = true,
  primaryKey = 'netRevenue',
  primaryName = 'Net Revenue',
  compareKey = 'prevRevenue',
  compareName = 'Previous Period',
  height = 300,
}) {
  const { isDark } = useTheme();
  const { settings } = useSettings();

  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revPrimaryGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4F46E5" stopOpacity={isDark ? 0.35 : 0.24} />
              <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="revPrevGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.14} />
              <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="label"
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={22}
          />
          <YAxis
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={62}
            tickFormatter={(v) => formatCurrency(v, settings.currency, true)}
          />
          <Tooltip content={<CustomTooltip valueType="currency" />} />
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
            iconType="circle"
            iconSize={8}
          />
          {showComparison && (
            <Area
              type="monotone"
              dataKey={compareKey}
              name={compareName}
              stroke="#94A3B8"
              strokeWidth={1.75}
              strokeDasharray="5 4"
              fill="url(#revPrevGrad)"
              dot={false}
            />
          )}
          <Area
            type="monotone"
            dataKey={primaryKey}
            name={primaryName}
            stroke="#4F46E5"
            strokeWidth={2.5}
            fill="url(#revPrimaryGrad)"
            activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#0F172A' : '#FFFFFF' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
