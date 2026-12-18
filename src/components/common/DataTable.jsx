import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import EmptyState from './EmptyState';

export default function DataTable({
  data = [],
  columns = [],
  title,
  subtitle,
  searchPlaceholder = 'Search records...',
  searchKeys = [],
  defaultSortKey,
  defaultSortDir = 'desc',
  initialPageSize = 10,
  pageSizeOptions = [10, 20, 50],
  onRowClick,
  toolbarExtra,
  emptyTitle = 'No records match your filters',
  emptyDescription = 'Try widening the global date range or adjusting your search query.',
  onResetEmpty,
  hideSearch = false,
}) {
  const { settings } = useSettings();
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState(defaultSortKey || columns.find((c) => c.sortable)?.key || '');
  const [sortDir, setSortDir] = useState(defaultSortDir);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) => {
      if (searchKeys.length > 0) {
        return searchKeys.some((k) => {
          const val = typeof k === 'function' ? k(row) : row[k];
          return String(val ?? '').toLowerCase().includes(q);
        });
      }
      return columns.some((c) => {
        const raw = typeof c.sortValue === 'function' ? c.sortValue(row) : row[c.key];
        return String(raw ?? '').toLowerCase().includes(q);
      });
    });
  }, [data, search, searchKeys, columns]);

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filteredData;

    const copy = [...filteredData];
    copy.sort((a, b) => {
      const va = typeof col.sortValue === 'function' ? col.sortValue(a) : a[col.key];
      const vb = typeof col.sortValue === 'function' ? col.sortValue(b) : b[col.key];

      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;

      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }

      const cmp = String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: 'base' });
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filteredData, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedData = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize;
    return sortedData.slice(startIdx, startIdx + pageSize);
  }, [sortedData, safePage, pageSize]);

  const handleSort = (col) => {
    if (!col.sortable) return;
    setPage(1);
    if (sortKey === col.key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDir('desc');
    }
  };

  const cellPad = settings.compactTables ? 'px-3.5 py-2.5' : 'px-4 py-3.5';

  return (
    <div className="print-card overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-xs dark:border-slate-800/90 dark:bg-slate-900/90">
      {(title || !hideSearch || toolbarExtra) && (
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            {title && (
              <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            {toolbarExtra}
            {!hideSearch && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {sortedData.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            actionLabel={search ? 'Clear Search' : onResetEmpty ? 'Reset Date Filter' : undefined}
            onAction={
              search
                ? () => setSearch('')
                : onResetEmpty
                  ? onResetEmpty
                  : undefined
            }
          />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                  {columns.map((col) => {
                    const isSorted = sortKey === col.key;
                    const alignCls =
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';

                    return (
                      <th
                        key={col.key}
                        onClick={() => handleSort(col)}
                        className={`whitespace-nowrap px-4 py-3 ${alignCls} ${
                          col.sortable
                            ? 'cursor-pointer select-none transition hover:text-slate-800 dark:hover:text-slate-200'
                            : ''
                        } ${col.headerClassName || ''}`}
                      >
                        <span
                          className={`inline-flex items-center gap-1 ${
                            col.align === 'right' ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <span>{col.label}</span>
                          {col.sortable && (
                            <span className="text-slate-400 dark:text-slate-500">
                              {isSorted ? (
                                sortDir === 'asc' ? (
                                  <ArrowUp className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                                ) : (
                                  <ArrowDown className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                                )
                              ) : (
                                <ArrowUpDown className="h-3 w-3 opacity-50" />
                              )}
                            </span>
                          )}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {paginatedData.map((row, idx) => (
                  <tr
                    key={row.id || row.orderId || idx}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`transition-colors ${
                      onRowClick
                        ? 'cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {columns.map((col) => {
                      const alignCls =
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left';
                      return (
                        <td
                          key={col.key}
                          className={`${cellPad} ${alignCls} text-slate-700 dark:text-slate-200 ${
                            col.cellClassName || ''
                          }`}
                        >
                          {col.render ? col.render(row) : row[col.key]}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-3">
              <span className="tabular-nums">
                Showing{' '}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {(safePage - 1) * pageSize + 1}
                </strong>
                –
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {Math.min(safePage * pageSize, sortedData.length)}
                </strong>{' '}
                of{' '}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {sortedData.length}
                </strong>{' '}
                records
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {pageSizeOptions.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} / page
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2.5 font-medium tabular-nums text-slate-700 dark:text-slate-200">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
