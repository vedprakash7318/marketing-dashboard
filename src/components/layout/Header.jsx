import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, RefreshCw, Settings, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAnalytics } from '../../context/AnalyticsContext';
import DateRangeFilter from '../common/DateRangeFilter';
import GlobalSearchBar from '../common/GlobalSearchBar';
import { NAV_ITEMS } from './Sidebar';

function resolvePageTitle(pathname) {
  if (pathname.startsWith('/products/')) return 'Product Details';
  if (pathname.startsWith('/customers/')) return 'Customer Details';
  const match = NAV_ITEMS.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));
  return match?.label || 'DigiCoders Sales';
}

export default function Header({ onOpenMobileMenu }) {
  const { isDark, toggleTheme } = useTheme();
  const { refreshData, loading } = useAnalytics();
  const location = useLocation();

  const pageTitle = resolvePageTitle(location.pathname);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-colors dark:border-slate-800/90 dark:bg-slate-950/90">
      <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-white">
            {pageTitle}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <GlobalSearchBar className="hidden md:block w-48 lg:w-64" />
          <DateRangeFilter />

          <button
            type="button"
            onClick={refreshData}
            disabled={loading}
            title="Refresh"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:border-indigo-300 hover:bg-slate-50 hover:text-indigo-600 disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-slate-800"
            aria-label="Refresh analytics data"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-indigo-600 dark:text-indigo-400' : ''}`} />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Light Mode' : 'Dark Mode'}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-slate-800"
            aria-label="Toggle Light and Dark mode"
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span className="hidden xl:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-600" />
                <span className="hidden xl:inline">Dark</span>
              </>
            )}
          </button>

          <Link
            to="/settings"
            title="Settings"
            className="hidden sm:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:border-indigo-300 hover:bg-slate-50 hover:text-indigo-600 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-slate-800"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Compact mobile search bar below header only on small screens */}
      <div className="border-t border-slate-100 px-4 py-2 md:hidden dark:border-slate-800">
        <GlobalSearchBar className="w-full" />
      </div>
    </header>
  );
}
