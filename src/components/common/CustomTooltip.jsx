import { useSettings } from '../../context/SettingsContext';
import { formatCurrencyExact, formatNumber } from '../../utils/formatters';

export default function CustomTooltip({
  active,
  payload,
  label,
  valueType = 'currency',
  formatterMap,
}) {
  const { settings } = useSettings();

  if (!active || !payload || payload.length === 0) return null;

  const firstItem = payload[0]?.payload;
  const heading = firstItem?.fullLabel || label;

  return (
    <div className="min-w-[180px] rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/95">
      <p className="mb-2 border-b border-slate-100 pb-1.5 text-xs font-semibold text-slate-800 dark:border-slate-800 dark:text-slate-100">
        {heading}
      </p>
      <div className="space-y-1.5">
        {payload.map((entry, idx) => {
          const key = entry.dataKey || entry.name;
          const specificType = formatterMap?.[key] || valueType;
          let formatted;
          if (specificType === 'currency') {
            formatted = formatCurrencyExact(entry.value, settings.currency);
          } else if (specificType === 'percent') {
            formatted = `${Number(entry.value || 0).toFixed(1)}%`;
          } else {
            formatted = formatNumber(entry.value);
          }

          return (
            <div key={`${key}-${idx}`} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || entry.fill || '#4F46E5' }}
                />
                {entry.name}
              </span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatted}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
