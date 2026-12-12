import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as K from '../src/modules/myhealth/core/index.mjs';
import en from '../src/i18n/en.mjs';
import es from '../src/i18n/es.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TODAY = '2026-11-14';
const mkRepo = () => {
  let n = 0;
  return K.createRepo(K.createMemoryAdapter(), {
    now: () => `2026-11-14T10:00:${String(n++).padStart(2, '0')}.000Z`,
    newId: () => `id${n}`,
    today: () => TODAY,
  });
};
const w = (value, date, extra = {}) => ({ type: 'weight', value, unit: 'kg', date, source: 'manual', ...extra });

test('units: conversions and round trips', () => {
  assert.equal(K.roundTo(K.toCanonical('weight', 154, 'lb'), 1), 69.9);
  assert.equal(K.roundTo(K.toCanonical('height', 70, 'in'), 1), 177.8);
  assert.deepEqual(K.cmToFtIn(177.8), { ft: 5, inch: 10 });
  assert.deepEqual(K.cmToFtIn(182.88), { ft: 6, inch: 0 });
  assert.equal(K.ftInToInches(5, 10), 70);
  assert.deepEqual(K.displayValue('weight', 70, 'imperial'), { value: 154.3, unit: 'lb' });
  assert.deepEqual(K.displayValue('body_fat_pct', 20, 'imperial'), { value: 20, unit: '%' });
  assert.deepEqual(K.displayValue('other', 80, 'imperial', 'cm'), { value: 80, unit: 'cm' });
});

test('validate: accepts a good entry, decimal comma, imperial', () => {
  let v = K.validateEntry(w('70,5', '2026-11-01'), { today: TODAY });
  assert.ok(v.ok); assert.equal(v.record.value, 70.5);
  v = K.validateEntry({ type: 'height', value: 70, unit: 'in', date: '2026-11-01', source: 'manual' }, { today: TODAY });
  assert.ok(v.ok); assert.equal(v.record.value, 177.8); assert.equal(v.record.unit, 'cm'); assert.equal(v.record.enteredUnit, 'in');
});

test('validate: rejects bad values, units, dates, sources, methods', () => {
  const codes = (i) => K.validateEntry(i, { today: TODAY }).errors.map((e) => e.code);
  assert.deepEqual(codes({}), ['type.invalid']);
  assert.ok(codes(w('', '2026-11-01')).includes('value.required'));
  assert.ok(codes(w('abc', '2026-11-01')).includes('value.invalid'));
  assert.ok(codes(w('-5', '2026-11-01')).includes('value.invalid'));
  assert.ok(codes(w(5, '2026-11-01')).includes('value.outOfRange'));
  assert.ok(codes(w(600, '2026-11-01')).includes('value.outOfRange'));
  assert.ok(codes(w(70, '2026-11-01', { unit: 'stone' })).includes('unit.invalid'));
  assert.ok(codes(w(70, '2026-11-15')).includes('date.future'));
  assert.ok(codes(w(70, '2026-02-30')).includes('date.invalid'));
  assert.ok(codes(w(70, '1899-12-31')).includes('date.tooOld'));
  assert.ok(codes(w(70, '2026-11-01', { source: undefined })).includes('source.required'));
  assert.ok(codes(w(70, '2026-11-01', { source: 'x' })).includes('source.invalid'));
  assert.ok(codes(w(70, '2026-11-01', { method: 'x' })).includes('method.invalid'));
  assert.ok(codes(w(70, '2026-11-01', { note: 'a'.repeat(501) })).includes('note.tooLong'));
});

test('validate: composition needs source AND method; "other" needs name and unit', () => {
  const base = { type: 'body_fat_pct', value: 22, date: '2026-11-01', source: 'smart_scale' };
  assert.ok(K.validateEntry(base, { today: TODAY }).errors.some((e) => e.code === 'method.required'));
  assert.ok(K.validateEntry({ ...base, method: 'bioimpedance' }, { today: TODAY }).ok);
  const o = { type: 'other', value: 80, unit: 'cm', date: '2026-11-01', source: 'manual', method: 'tape_measure' };
  assert.ok(K.validateEntry(o, { today: TODAY }).errors.some((e) => e.code === 'name.required'));
  assert.ok(K.validateEntry({ ...o, name: 'Waist' }, { today: TODAY }).ok);
  assert.ok(K.validateEntry({ ...o, name: 'Waist', unit: '' }, { today: TODAY }).errors.some((e) => e.code === 'unit.required'));
});

test('validate: soft range gives a warning, not an error', () => {
  const v = K.validateEntry(w(30, '2026-11-01'), { today: TODAY });
  assert.ok(v.ok); assert.equal(v.warnings[0].code, 'warn.unusualValue');
});

test('bmi: known values and guards', () => {
  assert.equal(K.calcBmi(70, 175), 22.9);
  assert.equal(K.calcBmi(0, 175), null);
  assert.equal(K.calcBmi(70, NaN), null);
  assert.equal(K.calcBmi(100, 200), 25);
});

test('bmi series: height applies by date, under-18 hidden, no categories', () => {
  const heights = [{ id: 'h1', date: '2026-01-01', value: 175 }, { id: 'h2', date: '2026-06-01', value: 176 }];
  const weights = [{ id: 'w0', date: '2025-12-01', value: 70 }, { id: 'w1', date: '2026-03-01', value: 70 }, { id: 'w2', date: '2026-07-01', value: 70 }];
  const s = K.bmiSeries(weights, heights);
  assert.equal(s.available, true);
  assert.deepEqual(s.points.map((p) => [p.heightId, p.heightFromLater]), [['h1', true], ['h1', false], ['h2', false]]);
  assert.equal(s.points[1].value, 22.9);
  assert.equal(K.bmiSeries(weights, heights, { ageYears: 17 }).reason, 'under18');
  assert.equal(K.bmiSeries(weights, [], {}).reason, 'noHeight');
  assert.equal(K.bmiSeries([], heights, {}).reason, 'noWeight');
  assert.ok(!Object.keys(s.points[0]).some((k) => /categor|label|status/i.test(k)));
});

test('repo: add, list order, warnings need confirmation', async () => {
  const r = mkRepo();
  assert.ok((await r.add(w(71, '2026-11-02'))).ok);
  assert.ok((await r.add(w(70, '2026-11-01'))).ok);
  assert.deepEqual((await r.list({ type: 'weight' })).map((x) => x.date), ['2026-11-01', '2026-11-02']);
  const bad = await r.add(w(70, '2026-11-20'));
  assert.equal(bad.ok, false); assert.equal(bad.errors[0].code, 'date.future');
  const unusual = await r.add(w(30, '2026-11-03'));
  assert.equal(unusual.needsConfirmation, true);
  assert.ok((await r.add(w(30, '2026-11-03'), { confirmWarnings: true })).ok);
});

test('repo: fat mass above recent weight warns', async () => {
  const r = mkRepo();
  await r.add(w(70, '2026-11-01'));
  const res = await r.add({ type: 'fat_mass', value: 80, unit: 'kg', date: '2026-11-02', source: 'manual', method: 'self_estimate' });
  assert.equal(res.needsConfirmation, true);
  assert.equal(res.warnings[0].code, 'warn.massExceedsWeight');
});

test('repo: correction keeps history; type immutable; soft delete and restore; purge', async () => {
  const r = mkRepo();
  const { record } = await r.add(w(70, '2026-11-01'));
  const u = await r.update(record.id, { value: 71.2, note: 'typo' });
  assert.ok(u.ok); assert.equal(u.record.rev, 2); assert.equal(u.record.value, 71.2);
  assert.equal(u.record.history.length, 1); assert.equal(u.record.history[0].value, 70);
  assert.equal((await r.update(record.id, { type: 'height' })).errors[0].code, 'type.immutable');
  assert.equal((await r.update(record.id, { value: 5 })).errors[0].code, 'value.outOfRange');
  assert.equal((await r.update('nope', { value: 70 })).errors[0].code, 'record.notFound');
  assert.ok((await r.remove(record.id)).ok);
  assert.equal((await r.list()).length, 0);
  assert.equal((await r.list({ includeDeleted: true })).length, 1);
  assert.ok((await r.restore(record.id)).ok);
  assert.equal((await r.list()).length, 1);
  await r.purge(record.id);
  assert.equal((await r.list({ includeDeleted: true })).length, 0);
});

test('repo: update in imperial keeps canonical storage', async () => {
  const r = mkRepo();
  const { record } = await r.add(w(70, '2026-11-01'));
  const u = await r.update(record.id, { value: 154, unit: 'lb' });
  assert.equal(u.record.value, 69.8532); assert.equal(u.record.unit, 'kg'); assert.equal(u.record.enteredUnit, 'lb');
});

test('chart: valid accessible svg, escaping, single point, empty', () => {
  const pts = [{ id: 'a', date: '2026-01-01', value: 70 }, { id: 'b', date: '2026-02-01', value: 69.2 }, { id: 'c', date: '2026-03-01', value: 71 }];
  const svg = K.renderLineChartSVG({ points: pts, title: 'Weight <history>', desc: 'Weight over time', unit: 'kg' });
  assert.match(svg, /^<svg[^>]+role="img"/);
  assert.match(svg, /<title id="kc-t">Weight &lt;history&gt;<\/title>/);
  assert.equal((svg.match(/<circle/g) || []).length, 3);
  assert.match(svg, /<polyline/);
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(svg), 'no external URLs');
  const one = K.renderLineChartSVG({ points: [pts[0]], title: 't' });
  assert.ok(!/<polyline/.test(one)); assert.equal((one.match(/<circle/g) || []).length, 1);
  assert.equal(K.renderLineChartSVG({ points: [], title: 't' }), '');
  const flat = K.yScale([70, 70]);
  assert.ok(flat.lo < 70 && flat.hi > 70);
  assert.deepEqual(K.chartTable(pts, { unit: 'kg' })[1], { date: '2026-02-01', value: 69.2, unit: 'kg' });
});

test('export: CSV escaping and formula-injection guard; JSON omits deleted', async () => {
  const r = mkRepo();
  const a = await r.add(w(70, '2026-11-01', { note: '=HYPERLINK("x")' }));
  await r.add(w(71, '2026-11-02', { note: 'said "ok", fine' }));
  const gone = await r.add(w(72, '2026-11-03'));
  await r.remove(gone.record.id);
  const recs = await r.list({ includeDeleted: true });
  const csv = K.exportCSV(recs, { unitSystem: 'imperial' });
  assert.ok(csv.startsWith(K.CSV_COLUMNS.join(',') + '\r\n'));
  assert.match(csv, /'=HYPERLINK\(""x""\)/);
  assert.match(csv, /"said ""ok"", fine"/);
  assert.match(csv, /154\.3,lb/);
  assert.equal(csv.trim().split('\r\n').length, 3);
  const j = JSON.parse(K.exportJSON(recs, { exportedAt: 'T' }));
  assert.equal(j.schema, K.EXPORT_SCHEMA); assert.equal(j.records.length, 2);
  assert.match(j.note, /not clinically verified/);
  assert.equal(a.ok, true);
  assert.match(K.exportFileName('csv', new Date(2026, 10, 14)), /^kyrosia-my-health-20261114\.csv$/);
});

test('provenance: never clinically verified', () => {
  const p = K.describeProvenance({ source: 'clinic_report', method: 'dexa' });
  assert.equal(p.clinicallyVerified, false); assert.equal(p.verificationKey, 'verification.notClinicallyVerified');
});

test('privacy: no console/network/storage calls in src (no logs, no third-party requests)', () => {
  const dir = join(root, 'src/modules/myhealth/core');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mjs'))) {
    const code = readFileSync(join(dir, f), 'utf8');
    assert.ok(!/console\.|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|import\(/.test(code), `${f} has forbidden call`);
  }
});

test('i18n: every key the code can emit exists in English (namespaced mh.)', () => {
  const keys = [
    ...['type.invalid','value.required','value.invalid','value.outOfRange','unit.invalid','unit.required','unit.tooLong','name.required','name.tooLong','date.required','date.invalid','date.future','date.tooOld','source.required','source.invalid','method.required','method.invalid','note.tooLong','record.notFound','type.immutable'].map((c) => `err.${c}`),
    'warn.unusualValue', 'warn.massExceedsWeight',
    ...K.SOURCES.map((s) => `source.${s}`), ...K.METHODS.map((m) => `method.${m}`), ...K.TYPES.map((t) => `type.${t}`),
    'verification.notClinicallyVerified',
  ];
  for (const k of keys) assert.ok(`mh.${k}` in en, `missing en key mh.${k}`);
});
