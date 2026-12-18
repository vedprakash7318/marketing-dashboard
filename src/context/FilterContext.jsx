import { createContext, useContext, useMemo, useState } from 'react';
import { addDays, resolveDateFilter, toISODateInput } from '../utils/dateUtils';
import { useSettings } from './SettingsContext';

const FilterContext = createContext(null);

export function FilterProvider({ children }) {
  const { settings } = useSettings();
  const [referenceDate] = useState(() => new Date());

  const [preset, setPreset] = useState(settings.defaultDatePreset || 'last_30_days');
  const [customStart, setCustomStart] = useState(() => toISODateInput(addDays(referenceDate, -29)));
  const [customEnd, setCustomEnd] = useState(() => toISODateInput(referenceDate));
  const [showComparison, setShowComparison] = useState(true);

  const dateWindow = useMemo(
    () =>
      resolveDateFilter(
        {
          preset,
          customStart,
          customEnd,
        },
        referenceDate
      ),
    [preset, customStart, customEnd, referenceDate]
  );

  const setCustomRange = (startStr, endStr) => {
    setCustomStart(startStr);
    setCustomEnd(endStr);
    setPreset('custom');
  };

  const resetFilter = () => {
    setPreset(settings.defaultDatePreset || 'last_30_days');
  };

  return (
    <FilterContext.Provider
      value={{
        preset,
        setPreset,
        customStart,
        setCustomStart,
        customEnd,
        setCustomEnd,
        setCustomRange,
        showComparison,
        setShowComparison,
        dateWindow,
        resetFilter,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
}

export function useDateFilter() {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error('useDateFilter must be used within FilterProvider');
  return ctx;
}
