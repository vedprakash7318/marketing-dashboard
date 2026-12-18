import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import CustomTooltip from '../common/CustomTooltip';

export function OrdersStatusBarChart({ data = [], height = 300 }) {
  const { isDark } = useTheme();
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="label"
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
          />
          <YAxis
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
            allowDecimals={false}
          />
          <Tooltip content={<CustomTooltip valueType="number" />} />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="circle" iconSize={8} />
          <Bar
            dataKey="completedOrders"
            name="Completed"
            stackId="orders"
            fill="#10B981"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="pendingOrders"
            name="Pending"
            stackId="orders"
            fill="#F59E0B"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="cancelledOrders"
            name="Cancelled"
            stackId="orders"
            fill="#F43F5E"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function SalesBarChart({ data = [], height = 300, mode = 'revenue_vs_orders' }) {
  const { isDark } = useTheme();
  const { settings } = useSettings();
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  if (mode === 'orders_stacked') {
    return <OrdersStatusBarChart data={data} height={height} />;
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="label"
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
          />
          <YAxis
            yAxisId="left"
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={62}
            tickFormatter={(v) => formatCurrency(v, settings.currency, true)}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={42}
            allowDecimals={false}
            tickFormatter={(v) => formatNumber(v)}
          />
          <Tooltip
            content={
              <CustomTooltip
                formatterMap={{
                  netRevenue: 'currency',
                  orders: 'number',
                  unitsSold: 'number',
                }}
              />
            }
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="circle" iconSize={8} />
          <Bar
            yAxisId="left"
            dataKey="netRevenue"
            name="Net Revenue"
            fill="#4F46E5"
            radius={[5, 5, 0, 0]}
            maxBarSize={36}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="orders"
            name="Total Orders"
            stroke="#0EA5E9"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#0EA5E9' }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
