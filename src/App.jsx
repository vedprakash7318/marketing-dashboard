import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { SettingsProvider } from './context/SettingsContext';
import { FilterProvider } from './context/FilterContext';
import { AnalyticsProvider } from './context/AnalyticsContext';
import DashboardLayout from './components/layout/DashboardLayout';
import OverviewDashboard from './pages/OverviewDashboard';
import SalesAnalytics from './pages/SalesAnalytics';
import ProductAnalytics from './pages/ProductAnalytics';
import ProductDetailView from './pages/ProductDetailView';
import CustomerAnalytics from './pages/CustomerAnalytics';
import CustomerDetailView from './pages/CustomerDetailView';
import OrderAnalytics from './pages/OrderAnalytics';
import RevenueAnalytics from './pages/RevenueAnalytics';
import DemandAnalysis from './pages/DemandAnalysis';
import ReportsExport from './pages/ReportsExport';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <FilterProvider>
          <AnalyticsProvider>
            <BrowserRouter>
              <DashboardLayout>
                <Routes>
                  <Route path="/" element={<OverviewDashboard />} />
                  <Route path="/sales" element={<SalesAnalytics />} />
                  <Route path="/products" element={<ProductAnalytics />} />
                  <Route path="/products/:productId" element={<ProductDetailView />} />
                  <Route path="/customers" element={<CustomerAnalytics />} />
                  <Route path="/customers/:customerId" element={<CustomerDetailView />} />
                  <Route path="/orders" element={<OrderAnalytics />} />
                  <Route path="/revenue" element={<RevenueAnalytics />} />
                  <Route path="/demand" element={<DemandAnalysis />} />
                  <Route path="/reports" element={<ReportsExport />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </DashboardLayout>
            </BrowserRouter>
          </AnalyticsProvider>
        </FilterProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}
