import axios from 'axios';

/**
 * Centralized Axios HTTP client configured for future REST API integration.
 * Components and analytics pages never call Axios directly; they go through
 * `analyticsService.js` so switching from local mock data to live backend
 * endpoints requires only toggling the adapter mode / base URL.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = typeof window !== 'undefined' ? window.localStorage.getItem('digicoders_auth_token') : null;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.metadata = { startTime: Date.now() };
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const normalized = {
      message: error.response?.data?.message || error.message || 'Network request failed',
      status: error.response?.status || 0,
      endpoint: error.config?.url,
    };
    return Promise.reject(normalized);
  }
);

export const API_ENDPOINTS = {
  DATASET_BOOTSTRAP: '/analytics/bootstrap',
  PRODUCTS: '/products',
  CUSTOMERS: '/customers',
  ORDERS: '/orders',
  REPORTS_EXPORT: '/reports/export',
  SETTINGS: '/settings',
};

export default apiClient;
