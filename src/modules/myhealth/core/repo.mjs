// Measurement repository (Chat 02). Storage goes through an ADAPTER so it can be bound to Chat 11's DataService.
// ASSUMED adapter contract (Chat 11 not yet delivered; adapt when HANDOFF-chat11 arrives):
//   async get(collection, id) / put(collection, id, obj) / delete(collection, id) / list(collection)
// Collection registered with Chat 11: "kyrosia.myhealth.measurements", data class C (restricted health data).
// No logging of any kind in this module: no health data in logs.

import { validateEntry, localToday } from './ranges.mjs';

export const COLLECTION = 'kyrosia.myhealth.measurements';

export function createMemoryAdapter() {
  const store = new Map();
  const col = (c) => (store.has(c) ? store.get(c) : store.set(c, new Map()).get(c));
  return {
    async get(c, id) { const v = col(c).get(id); return v ? structuredClone(v) : null; },
    async put(c, id, obj) { col(c).set(id, structuredClone(obj)); },
    async delete(c, id) { col(c).delete(id); },
    async list(c) { return [...col(c).values()].map((v) => structuredClone(v)); },
  };
}

const sortRecords = (a, b) =>
  a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;

const DAY = 86_400_000;
const days = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };

// Soft cross-checks that need other records. Warnings only; the user may confirm and save.
function crossCheck(record, all) {
  const warnings = [];
  if (record.type === 'fat_mass' || record.type === 'muscle_mass') {
    const weights = all.filter((r) => r.type === 'weight' && !r.deletedAt && r.date <= record.date).sort(sortRecords);
    const w = weights[weights.length - 1];
    if (w && days(record.date) - days(w.date) <= 30 && record.value > w.value) {
      warnings.push({ field: 'value', code: 'warn.massExceedsWeight' });
    }
  }
  return warnings;
}

const snapshot = (r) => ({
  rev: r.rev, value: r.value, unit: r.unit, date: r.date, source: r.source, method: r.method,
  name: r.name, note: r.note, enteredValue: r.enteredValue, enteredUnit: r.enteredUnit, updatedAt: r.updatedAt,
});

export function createRepo(adapter, { now = () => new Date().toISOString(), newId = () => crypto.randomUUID(), today = localToday } = {}) {
  const all = async () => (await adapter.list(COLLECTION)).sort(sortRecords);

  async function add(input, { confirmWarnings = false } = {}) {
    const v = validateEntry(input, { today: today() });
    if (!v.ok) return { ok: false, errors: v.errors };
    const warnings = [...v.warnings, ...crossCheck(v.record, await all())];
    if (warnings.length && !confirmWarnings) return { ok: false, needsConfirmation: true, warnings };
    const t = now();
    const rec = { id: newId(), ...v.record, createdAt: t, updatedAt: t, rev: 1, history: [], deletedAt: null };
    await adapter.put(COLLECTION, rec.id, rec);
    return { ok: true, record: rec, warnings };
  }

  // Correction keeps the previous version in record.history; nothing is silently overwritten.
  async function update(id, patch, { confirmWarnings = false } = {}) {
    const cur = await adapter.get(COLLECTION, id);
    if (!cur || cur.deletedAt) return { ok: false, errors: [{ field: 'id', code: 'record.notFound' }] };
    if (patch.type && patch.type !== cur.type) return { ok: false, errors: [{ field: 'type', code: 'type.immutable' }] };
    const base = {
      type: cur.type, value: cur.enteredValue, unit: cur.enteredUnit, date: cur.date,
      source: cur.source, method: cur.method, name: cur.name, note: cur.note,
    };
    const v = validateEntry({ ...base, ...patch, type: cur.type }, { today: today() });
    if (!v.ok) return { ok: false, errors: v.errors };
    const others = (await all()).filter((r) => r.id !== id);
    const warnings = [...v.warnings, ...crossCheck(v.record, others)];
    if (warnings.length && !confirmWarnings) return { ok: false, needsConfirmation: true, warnings };
    const next = {
      ...cur, ...v.record, rev: cur.rev + 1, updatedAt: now(),
      history: [...cur.history, snapshot(cur)],
    };
    await adapter.put(COLLECTION, id, next);
    return { ok: true, record: next, warnings };
  }

  async function remove(id) { // soft delete: recoverable, still in history
    const cur = await adapter.get(COLLECTION, id);
    if (!cur) return { ok: false, errors: [{ field: 'id', code: 'record.notFound' }] };
    cur.deletedAt = now();
    await adapter.put(COLLECTION, id, cur);
    return { ok: true };
  }

  async function restore(id) {
    const cur = await adapter.get(COLLECTION, id);
    if (!cur) return { ok: false, errors: [{ field: 'id', code: 'record.notFound' }] };
    cur.deletedAt = null;
    await adapter.put(COLLECTION, id, cur);
    return { ok: true };
  }

  // Permanent deletion (user's "delete my data"; final rules belong to Chat 12 / Chat 11).
  async function purge(id) { await adapter.delete(COLLECTION, id); return { ok: true }; }
  async function purgeAll() { for (const r of await adapter.list(COLLECTION)) await adapter.delete(COLLECTION, r.id); return { ok: true }; }

  async function list({ type, includeDeleted = false } = {}) {
    return (await all()).filter((r) => (includeDeleted || !r.deletedAt) && (!type || r.type === type));
  }

  return { add, update, remove, restore, purge, purgeAll, list };
}
