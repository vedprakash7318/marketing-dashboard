import * as XLSX from 'xlsx';

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Triggers browser download of a UTF-8 BOM RFC-4180 CSV file.
 */
export function exportToCSV({ filename, columns, rows }) {
  const header = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const val = typeof c.accessor === 'function' ? c.accessor(row) : row[c.key];
          return escapeCsvCell(val);
        })
        .join(',')
    )
    .join('\r\n');

  const csvContent = '\uFEFF' + header + '\r\n' + body;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

/**
 * Generates and downloads a formatted multi-sheet Excel (.xlsx) workbook using SheetJS.
 */
export function exportToExcel({ filename, sheetName = 'Report', columns, rows, summaryRows = [] }) {
  const wb = XLSX.utils.book_new();

  // Primary data sheet
  const dataObjects = rows.map((row) => {
    const obj = {};
    columns.forEach((col) => {
      const val = typeof col.accessor === 'function' ? col.accessor(row) : row[col.key];
      obj[col.label] = val ?? '';
    });
    return obj;
  });

  const ws = XLSX.utils.json_to_sheet(dataObjects);
  ws['!cols'] = columns.map((col) => {
    const maxLen = Math.max(
      col.label.length,
      ...dataObjects.slice(0, 100).map((r) => String(r[col.label] ?? '').length)
    );
    return { wch: Math.min(42, Math.max(12, maxLen + 3)) };
  });
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));

  // Optional executive summary sheet
  if (summaryRows.length > 0) {
    const summaryWs = XLSX.utils.json_to_sheet(summaryRows);
    summaryWs['!cols'] = [{ wch: 28 }, { wch: 24 }, { wch: 36 }];
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Executive Summary');
  }

  const outName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, outName);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerPrintReport() {
  window.print();
}
