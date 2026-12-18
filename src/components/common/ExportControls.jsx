import { FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { exportToCSV, exportToExcel, triggerPrintReport } from '../../services/exportService';

export default function ExportControls({
  filename = 'digicoders-report',
  sheetName = 'Report',
  columns = [],
  rows = [],
  summaryRows = [],
  showPrint = true,
  compact = false,
}) {
  const handleCsv = () => {
    exportToCSV({ filename, columns, rows });
  };

  const handleExcel = () => {
    exportToExcel({ filename, sheetName, columns, rows, summaryRows });
  };

  const btnBase = compact
    ? 'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition'
    : 'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition';

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCsv}
        disabled={rows.length === 0}
        className={`${btnBase} border-slate-200 bg-white text-slate-700 shadow-xs hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800`}
      >
        <FileText className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
        <span>Export CSV</span>
      </button>

      <button
        type="button"
        onClick={handleExcel}
        disabled={rows.length === 0}
        className={`${btnBase} border-emerald-200 bg-emerald-50/70 text-emerald-800 shadow-xs hover:bg-emerald-100/80 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25`}
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        <span>Export Excel (.xlsx)</span>
      </button>

      {showPrint && (
        <button
          type="button"
          onClick={triggerPrintReport}
          className={`${btnBase} border-indigo-200 bg-indigo-50/70 text-indigo-700 shadow-xs hover:bg-indigo-100/80 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25`}
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print Layout</span>
        </button>
      )}
    </div>
  );
}
