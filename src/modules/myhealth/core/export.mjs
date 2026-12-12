// Optional, user-triggered export (JSON / CSV). Produces strings only; the UI offers the download.
// Nothing is sent anywhere. Every row carries source and method; nothing is marked clinically verified.

import { displayValue } from './units.mjs';

export const EXPORT_SCHEMA = 'kyrosia.myhealth.export/1';
export const EXPORT_NOTE = 'Values are as entered or reported by the source shown. They are not clinically verified. BMI is an indicator, not a health assessment.';

export function exportJSON(records, { unitSystem = 'metric', exportedAt = new Date().toISOString() } = {}) {
  return JSON.stringify({
    schema: EXPORT_SCHEMA,
    exportedAt,
    note: EXPORT_NOTE,
    unitSystem,
    records: records.filter((r) => !r.deletedAt),
  }, null, 2);
}

const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (typeof v === 'string' && FORMULA_START.test(s)) s = `'${s}`; // spreadsheet formula-injection guard
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const CSV_COLUMNS = ['date', 'type', 'name', 'value', 'unit', 'canonical_value', 'canonical_unit', 'source', 'method', 'note', 'updated_at'];

export function exportCSV(records, { unitSystem = 'metric' } = {}) {
  const rows = records.filter((r) => !r.deletedAt).map((r) => {
    const d = displayValue(r.type, r.value, unitSystem, r.unit);
    return [r.date, r.type, r.name, d.value, d.unit, r.value, r.unit, r.source, r.method, r.note, r.updatedAt].map(csvCell).join(',');
  });
  return [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}

export function exportFileName(ext, d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `kyrosia-my-health-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.${ext}`;
}
