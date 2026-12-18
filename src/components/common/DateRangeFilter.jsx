import { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown } from 'lucide-react';
import { useDateFilter } from '../../context/FilterContext';
import { DATE_PRESETS, formatRangeDisplay } from '../../utils/dateUtils';

export default function DateRangeFilter() {
  const {
    preset,
    setPreset,
    customStart,
    customEnd,
    setCustomRange,
    showComparison,
    setShowComparison,
    dateWindow,
  } = useDateFilter();

  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(customStart);
  const [draftEnd, setDraftEnd] = useState(customEnd);
  const [showCustomInputs, setShowCustomInputs] = useState(preset === 'custom');
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }
  }, [open]);

  const handleToggleOpen = () => {
    setOpen((prev) => {
      if (!prev) {
        setDraftStart(customStart);
        setDraftEnd(customEnd);
        setShowCustomInputs(preset === 'custom');
      }
      return !prev;
    });
  };

  const handleSelectPreset = (id) => {
    if (id === 'custom') {
      setShowCustomInputs(true);
      return;
    }
    setShowCustomInputs(false);
    setPreset(id);
    setOpen(false);
  };

  const handleApplyCustom = (e) => {
    e.preventDefault();
    if (!draftStart || !draftEnd) return;
    setCustomRange(draftStart, draftEnd);
    setOpen(false);
  };

  const currentRangeText = formatRangeDisplay(dateWindow.start, dateWindow.end);

  return (
    <div className="relative flex items-center" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs transition hover:border-indigo-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:bg-slate-800"
      >
        <Calendar className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
        <span className="font-semibold text-slate-900 dark:text-white">
          {preset === 'custom' ? currentRangeText : dateWindow.presetLabel}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[300px] sm:w-[340px] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl ring-1 ring-black/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Date Range
            </span>
            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 tabular-nums">
              {currentRangeText}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            {DATE_PRESETS.map((item) => {
              const active =
                item.id === 'custom'
                  ? showCustomInputs || preset === 'custom'
                  : preset === item.id && !showCustomInputs;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPreset(item.id)}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                    item.id === 'custom'
                      ? 'col-span-2 mt-1 border border-dashed border-slate-200 dark:border-slate-700'
                      : ''
                  } ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>

          {showCustomInputs && (
            <form
              onSubmit={handleApplyCustom}
              className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700/80 dark:bg-slate-800/50"
            >
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    From
                  </label>
                  <input
                    type="date"
                    value={draftStart}
                    max={draftEnd}
                    onChange={(e) => setDraftStart(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    To
                  </label>
                  <input
                    type="date"
                    value={draftEnd}
                    min={draftStart}
                    onChange={(e) => setDraftEnd(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-indigo-600 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                Apply
              </button>
            </form>
          )}

          <label className="mt-2.5 flex cursor-pointer items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <span>Compare previous period</span>
            <input
              type="checkbox"
              checked={showComparison}
              onChange={(e) => setShowComparison(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-indigo-600"
            />
          </label>
        </div>
      )}
    </div>
  );
}
