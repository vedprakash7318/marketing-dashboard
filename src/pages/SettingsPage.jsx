import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Server,
  Sliders,
  Sun,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { useAnalytics } from '../context/AnalyticsContext';
import { DATE_PRESETS } from '../utils/dateUtils';
import analyticsService from '../services/analyticsService';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { settings, updateSettings, resetSettings } = useSettings();
  const { dataset, refreshData } = useAnalytics();

  const [pingResult, setPingResult] = useState(null);
  const [pingLoading, setPingLoading] = useState(false);

  const handleTestApi = async () => {
    setPingLoading(true);
    const res = await analyticsService.pingApiEndpoint(settings.apiBaseUrl);
    setPingResult(res);
    setPingLoading(false);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Dashboard & Analytics Configuration
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Configure theme appearance, customer inactivity thresholds, revenue accounting rules, and API integration.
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
          Reset to Defaults
        </button>
      </div>

      {/* 1. Theme & Display Appearance */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Sun className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Appearance & Display Preferences
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch smoothly between crisp Light Mode, rich Dark Mode, or OS System Preference.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { id: 'light', label: 'Light Mode', desc: 'Clean bright analytical workspace', icon: Sun },
            { id: 'dark', label: 'Dark Mode', desc: 'Low-glare obsidian BI surface', icon: Moon },
            { id: 'system', label: 'System Default', desc: 'Follow OS light/dark schedule', icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/25 dark:border-indigo-500/60 dark:bg-indigo-500/15'
                    : 'border-slate-200 hover:border-indigo-300 dark:border-slate-700 dark:hover:border-indigo-500/40'
                }`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {opt.label}
                    </span>
                    {active && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {opt.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Organization Name
            </label>
            <input
              type="text"
              value={settings.companyName}
              onChange={(e) => updateSettings({ companyName: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Display Currency
            </label>
            <select
              value={settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
              <option value="INR">INR (₹) — Indian Rupee</option>
            </select>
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
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Analytics & Behavioral Rules */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Analytics Logic & Customer Inactivity Rules
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changes immediately recalculate KPIs, customer segments, and reports across the entire app.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Customer Inactivity Period (Days)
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
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Accounts with no valid order within this many days become Inactive.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              "Not Ordered Recently" Window (Days)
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
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Flags accounts drifting toward churn before full inactivity.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Default Date Filter Preset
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
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Applied automatically on initial dashboard load.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              Include Pending Orders in Recognized Revenue
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              When disabled (recommended), only settled Completed & Refunded orders count toward Revenue & Units Sold.
            </p>
          </div>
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

      {/* 3. Data Source & Future Axios API Integration */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
            <Server className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Data Repository & Axios REST API Integration
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Currently powered by the realistic local dataset. Ready to switch to a live backend via Axios.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Database className="h-3.5 w-3.5 text-indigo-500" />
              <span>Catalog Products</span>
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {dataset?.products.length || 0}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Database className="h-3.5 w-3.5 text-emerald-500" />
              <span>Customer Accounts</span>
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {dataset?.customers.length || 0}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Database className="h-3.5 w-3.5 text-blue-500" />
              <span>Historical Orders (2024–2026)</span>
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {dataset?.orders.length || 0}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Axios Backend API Base URL
            </label>
            <input
              type="text"
              value={settings.apiBaseUrl}
              onChange={(e) => updateSettings({ apiBaseUrl: e.target.value })}
              placeholder="https://api.yourdomain.com/v1"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex items-end gap-2 sm:col-span-4">
            <button
              type="button"
              onClick={handleTestApi}
              disabled={pingLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${pingLoading ? 'animate-spin' : ''}`} />
              Test Axios Endpoint
            </button>
          </div>
        </div>

        {pingResult && (
          <div
            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
              pingResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200'
            }`}
          >
            {pingResult.ok
              ? `Connected (${pingResult.status}) in ${pingResult.latencyMs}ms.`
              : `${pingResult.message} — checked in ${pingResult.latencyMs}ms. Staying on Local Dataset.`}
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={refreshData}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Re-sync & Reload Analytics Engine
          </button>
        </div>
      </section>
    </div>
  );
}
