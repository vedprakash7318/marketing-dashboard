import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import analyticsService from '../services/analyticsService';
import {
  buildTimeSeriesWithComparison,
  computeCustomerDetailAnalytics,
  computeDashboardAnalytics,
  computeProductDetailAnalytics,
} from '../services/analyticsEngine';
import { useDateFilter } from './FilterContext';
import { useSettings } from './SettingsContext';

const AnalyticsContext = createContext(null);

export function AnalyticsProvider({ children }) {
  const { dateWindow } = useDateFilter();
  const { settings } = useSettings();

  const [dataset, setDataset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDataset = useCallback(async (delayMs = 240) => {
    setLoading(true);
    setError(null);
    try {
      const db = await analyticsService.fetchDataset({ simulateDelayMs: delayMs });
      setDataset(db);
    } catch (err) {
      setError(err?.message || 'Failed to load analytics dataset');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    analyticsService
      .fetchDataset({ simulateDelayMs: 240 })
      .then((db) => {
        if (!active) return;
        setDataset(db);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Failed to load analytics dataset');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const analytics = useMemo(() => {
    if (!dataset) return null;
    return computeDashboardAnalytics(dataset, dateWindow, settings);
  }, [dataset, dateWindow, settings]);

  const getTimeSeries = useCallback(
    (granularity = 'auto') => {
      if (!dataset) return { granularity: 'daily', series: [] };
      return buildTimeSeriesWithComparison(
        dataset.orders,
        dateWindow,
        granularity,
        Boolean(settings.includePendingRevenue)
      );
    },
    [dataset, dateWindow, settings.includePendingRevenue]
  );

  const getProductDetail = useCallback(
    (productId) => {
      if (!dataset) return null;
      return computeProductDetailAnalytics(dataset, productId, dateWindow, settings);
    },
    [dataset, dateWindow, settings]
  );

  const getCustomerDetail = useCallback(
    (customerId) => {
      if (!dataset) return null;
      return computeCustomerDetailAnalytics(dataset, customerId, dateWindow, settings);
    },
    [dataset, dateWindow, settings]
  );

  return (
    <AnalyticsContext.Provider
      value={{
        dataset,
        analytics,
        loading,
        error,
        refreshData: () => loadDataset(320),
        getTimeSeries,
        getProductDetail,
        getCustomerDetail,
      }}
    >
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) throw new Error('useAnalytics must be used within AnalyticsProvider');
  return ctx;
}
