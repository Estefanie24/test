// Validation ranges and entry validation (Chat 02). Ranges are in CANONICAL units (cm, kg, %).
// Hard range  -> entry rejected. Soft range -> entry allowed after the user confirms.
// Messages are i18n keys, never English text (Autonomy Pack A4: resource files from day one).

import { TYPES, COMPOSITION_TYPES, allowedUnits, canonicalUnit, toCanonical, roundTo } from './units.mjs';

export const SOURCES = Object.freeze(['manual', 'smart_scale', 'clinic_report', 'gym_device', 'imported_file', 'other']);
export const METHODS = Object.freeze([
  'bioimpedance', 'dexa', 'skinfold', 'tape_measure', 'scale', 'stadiometer', 'self_estimate', 'calculated', 'other',
]);

export const RANGES = Object.freeze({
  height:       { min: 100, max: 250, softMin: 130, softMax: 220 },
  weight:       { min: 20,  max: 500, softMin: 35,  softMax: 250 },
  body_fat_pct: { min: 2,   max: 70,  softMin: 4,   softMax: 60 },
  fat_mass:     { min: 0.5, max: 300, softMin: 1,   softMax: 200 },
  muscle_mass:  { min: 5,   max: 150, softMin: 10,  softMax: 100 },
  other:        { min: 0,   max: 1_000_000 },
});

export const LIMITS = Object.freeze({ nameMax: 40, unitMax: 12, noteMax: 500, earliestDate: '1900-01-01' });

export function localToday(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Accepts numbers or numeric strings, with "." or "," as decimal separator.
export function parseDecimal(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null;
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

export function isRealDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function validateEntry(input, { today = localToday() } = {}) {
  const errors = [];
  const warnings = [];
  const err = (field, code, params) => errors.push(params ? { field, code, params } : { field, code });

  const type = input?.type;
  if (!TYPES.includes(type)) {
    err('type', 'type.invalid');
    return { ok: false, errors, warnings };
  }

  // value
  let entered = null;
  if (input.value === undefined || input.value === null || input.value === '') err('value', 'value.required');
  else {
    entered = parseDecimal(input.value);
    if (entered === null) err('value', 'value.invalid');
  }

  // unit
  let unit = input.unit;
  const allowed = allowedUnits(type);
  let unitOk = true;
  if (allowed) {
    if (unit === undefined || unit === null || unit === '') unit = canonicalUnit(type);
    if (!allowed.includes(unit)) { err('unit', 'unit.invalid'); unitOk = false; }
  } else {
    unit = typeof unit === 'string' ? unit.trim() : '';
    if (!unit) { err('unit', 'unit.required'); unitOk = false; }
    else if (unit.length > LIMITS.unitMax) { err('unit', 'unit.tooLong', { max: LIMITS.unitMax }); unitOk = false; }
  }

  // name (only "other")
  let name = null;
  if (type === 'other') {
    name = typeof input.name === 'string' ? input.name.trim() : '';
    if (!name) err('name', 'name.required');
    else if (name.length > LIMITS.nameMax) err('name', 'name.tooLong', { max: LIMITS.nameMax });
  }

  // canonical value + range
  let value = null;
  if (entered !== null && unitOk) {
    value = roundTo(toCanonical(type, entered, unit), 4);
    const r = RANGES[type];
    const cu = canonicalUnit(type) ?? unit;
    if (value < r.min || value > r.max) err('value', 'value.outOfRange', { min: r.min, max: r.max, unit: cu });
    else if (r.softMin !== undefined && (value < r.softMin || value > r.softMax)) {
      warnings.push({ field: 'value', code: 'warn.unusualValue', params: { min: r.softMin, max: r.softMax, unit: cu } });
    }
  }

  // date
  const date = input.date;
  if (!date) err('date', 'date.required');
  else if (!isRealDate(date)) err('date', 'date.invalid');
  else if (date > today) err('date', 'date.future');
  else if (date < LIMITS.earliestDate) err('date', 'date.tooOld');

  // source (every entry) and method (required for composition)
  if (!input.source) err('source', 'source.required');
  else if (!SOURCES.includes(input.source)) err('source', 'source.invalid');

  const methodRequired = COMPOSITION_TYPES.includes(type);
  if (!input.method) { if (methodRequired) err('method', 'method.required'); }
  else if (!METHODS.includes(input.method)) err('method', 'method.invalid');

  // note
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (note.length > LIMITS.noteMax) err('note', 'note.tooLong', { max: LIMITS.noteMax });

  if (errors.length) return { ok: false, errors, warnings };
  return {
    ok: true,
    errors,
    warnings,
    record: {
      type, value, unit: canonicalUnit(type) ?? unit, date,
      source: input.source, method: input.method ?? null, name, note,
      enteredValue: entered, enteredUnit: unit,
    },
  };
}

// Provenance: every value shows source and method. Nothing is ever labelled clinically verified in the MVP
// (manual or estimated values must never look verified; verification is a Phase 3 professional-pathway topic).
export function describeProvenance(record) {
  return {
    sourceKey: `source.${record.source}`,
    methodKey: record.method ? `method.${record.method}` : null,
    verificationKey: 'verification.notClinicallyVerified',
    clinicallyVerified: false,
  };
}
