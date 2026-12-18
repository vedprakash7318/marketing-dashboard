import {
  CheckCircle2,
  Database,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sun,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { useAnalytics } from '../context/AnalyticsContext';
import { DATE_PRESETS } from '../utils/dateUtils';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { settings, updateSettings, resetSettings } = useSettings();
  const { dataset, refreshData } = useAnalytics();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            DigiCoders Settings
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Theme, currency (₹ INR), and analytics preferences
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetSettings();
            setTheme('light');
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </button>
      </div>

      {/* Appearance */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-4 flex items-center gap-2">
          <Sun className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Theme & Display</h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { id: 'light', label: 'Light Mode', icon: Sun },
            { id: 'dark', label: 'Dark Mode', icon: Moon },
            { id: 'system', label: 'System', icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-500/60 dark:bg-indigo-500/15'
                    : 'border-slate-200 hover:border-indigo-300 dark:border-slate-700 dark:hover:border-indigo-500/40'
                }`}
              >
                <span className="flex items-center gap-2.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <Icon className={`h-4 w-4 ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                  {opt.label}
                </span>
                {active && <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Currency
            </label>
            <div className="mt-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              ₹ INR (Indian Rupees)
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Table Density
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {[
                { val: false, label: 'Comfortable' },
                { val: true, label: 'Compact' },
              ].map((d) => (
                <button
                  key={String(d.val)}
                  type="button"
                  onClick={() => updateSettings({ compactTables: d.val })}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    settings.compactTables === d.val
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Analytics Rules */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-4 flex items-center gap-2">
          <Sliders className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Analytics Rules</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Inactive Threshold (Days)
            </label>
            <input
              type="number"
              min={7}
              max={730}
              value={settings.inactivityDays}
              onChange={(e) =>
                updateSettings({ inactivityDays: Math.max(7, Number(e.target.value) || 90) })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs tabular-nums text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Not Recent Warning (Days)
            </label>
            <input
              type="number"
              min={7}
              max={365}
              value={settings.recentWarningDays}
              onChange={(e) =>
                updateSettings({ recentWarningDays: Math.max(7, Number(e.target.value) || 45) })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs tabular-nums text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Default Date Filter
            </label>
            <select
              value={settings.defaultDatePreset}
              onChange={(e) => updateSettings({ defaultDatePreset: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {DATE_PRESETS.filter((p) => p.id !== 'custom').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <span className="text-xs font-semibold text-slate-900 dark:text-white">
            Include Pending Orders in Revenue
          </span>
          <button
            type="button"
            onClick={() =>
              updateSettings({ includePendingRevenue: !settings.includePendingRevenue })
            }
            role="switch"
            aria-checked={settings.includePendingRevenue}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
              settings.includePendingRevenue ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                settings.includePendingRevenue ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Dataset Summary */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Data Summary</h3>
          </div>
          <button
            type="button"
            onClick={refreshData}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload Data
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Products</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {dataset?.products.length || 0}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Customers</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {dataset?.customers.length || 0}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Orders</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {dataset?.orders.length || 0}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
