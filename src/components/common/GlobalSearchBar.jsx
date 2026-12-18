import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Package, Search, Users, X } from 'lucide-react';
import { useAnalytics } from '../../context/AnalyticsContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency } from '../../utils/formatters';
import CustomerAvatar from './CustomerAvatar';
import ProductThumb from './ProductThumb';
import StatusBadge from './StatusBadge';

export default function GlobalSearchBar({ placeholder = 'Search customer, company, phone, or SKU... (Ctrl+K)', className = '' }) {
  const navigate = useNavigate();
  const { analytics } = useAnalytics();
  const { settings } = useSettings();

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    function handleKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const results = useMemo(() => {
    if (!analytics) return { customers: [], products: [] };
    const q = query.trim().toLowerCase();

    if (!q) {
      return {
        customers: [...analytics.customers]
          .sort((a, b) => b.lifetimeSpending - a.lifetimeSpending)
          .slice(0, 5),
        products: [...analytics.products]
          .sort((a, b) => b.totalRevenue - a.totalRevenue)
          .slice(0, 3),
      };
    }

    const matchedCustomers = analytics.customers
      .filter((c) =>
        [c.name, c.company, c.email, c.phone, c.city, c.country, c.id]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .sort((a, b) => b.lifetimeSpending - a.lifetimeSpending)
      .slice(0, 7);

    const matchedProducts = analytics.products
      .filter((p) =>
        [p.name, p.sku, p.category, p.id].join(' ').toLowerCase().includes(q)
      )
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 4);

    return { customers: matchedCustomers, products: matchedProducts };
  }, [analytics, query]);

  const handleSelectCustomer = (customerId) => {
    setOpen(false);
    setQuery('');
    navigate(`/customers/${customerId}`);
  };

  const handleSelectProduct = (productId) => {
    setOpen(false);
    setQuery('');
    navigate(`/products/${productId}`);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8.5 pr-8 text-xs text-slate-800 placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && analytics && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[440px] min-w-[320px] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xl ring-1 ring-black/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10">
          {/* Customers Section */}
          <div>
            <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              <span className="flex items-center gap-1.5">
                <Users className="h-3 w-3 text-indigo-500" />
                {query ? `Matching Customers (${results.customers.length})` : 'Top Customers — Quick Jump'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/customers');
                }}
                className="text-indigo-600 hover:underline dark:text-indigo-400"
              >
                View All
              </button>
            </div>

            {results.customers.length === 0 ? (
              <p className="px-2 py-2 text-xs text-slate-400">No customers matched "{query}".</p>
            ) : (
              <div className="space-y-1">
                {results.customers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCustomer(c.id)}
                    className="flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-indigo-50/70 dark:hover:bg-indigo-500/15"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CustomerAvatar name={c.name} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                            {c.name}
                          </span>
                          <StatusBadge status={c.customerStatus} size="xs" />
                        </div>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {c.company} • {c.city} • {c.lifetimeOrders} orders
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold tabular-nums text-slate-800 dark:text-slate-200">
                        {formatCurrency(c.lifetimeSpending, settings.currency, true)}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Products Section */}
          <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
            <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              <span className="flex items-center gap-1.5">
                <Package className="h-3 w-3 text-emerald-500" />
                {query ? `Matching Products (${results.products.length})` : 'Top Products'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/products');
                }}
                className="text-indigo-600 hover:underline dark:text-indigo-400"
              >
                View All
              </button>
            </div>

            {results.products.length === 0 ? (
              <p className="px-2 py-2 text-xs text-slate-400">No products matched "{query}".</p>
            ) : (
              <div className="space-y-1">
                {results.products.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProduct(p.id)}
                    className="flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/70"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProductThumb product={p} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {p.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {p.sku} • {p.category}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCurrency(p.totalRevenue, settings.currency, true)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
