import apiClient, { API_ENDPOINTS } from './apiClient';
import { getMockDatabase } from './mockDatabase';

/**
 * Service repository layer abstracting data retrieval.
 * By default, runs in 'mock' mode using the deterministic seeded dataset.
 * When a backend REST server is connected, switching `dataSourceMode` to 'api'
 * routes requests through Axios (`apiClient`) without changing any UI code.
 */
class AnalyticsService {
  constructor() {
    this.mode = 'mock';
  }

  setMode(mode) {
    this.mode = mode === 'api' ? 'api' : 'mock';
  }

  async fetchDataset({ simulateDelayMs = 220 } = {}) {
    if (this.mode === 'api') {
      const response = await apiClient.get(API_ENDPOINTS.DATASET_BOOTSTRAP);
      return response.data;
    }

    // Brief micro-delay lets loading skeletons render gracefully on initial boot/refresh
    if (simulateDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, simulateDelayMs));
    }

    return getMockDatabase(new Date());
  }

  async pingApiEndpoint(customBaseUrl) {
    const start = performance.now();
    try {
      const target = customBaseUrl || apiClient.defaults.baseURL;
      const response = await apiClient.get('/health', { baseURL: target, timeout: 3000 });
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - start),
        status: response.status,
      };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Math.round(performance.now() - start),
        message: err.message || 'Backend API not reachable (using local dataset)',
      };
    }
  }
}

export const analyticsService = new AnalyticsService();
export default analyticsService;
