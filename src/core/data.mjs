// DataService (Role 11). Local-first storage: IndexedDB in the browser, in-memory fallback/tests.
// Contract (also used by My Health's repo): async get(c,id), put(c,id,obj), delete(c,id), list(c).
// Every stored object carries its own key in `id` (DailyCare days use the ISO date as id).
// Enforcement: unregistered collections are refused; class C writes need the collection's consent.
// Not encrypted at rest in the MVP (accepted default; disclosed in Settings > Privacy).
import { COLLECTIONS } from './contracts.mjs';

export class ConsentRequiredError extends Error {
  constructor(consentId) { super(`consent required: ${consentId}`); this.name = 'ConsentRequiredError'; this.consentId = consentId; }
}

export function createMemoryStore() {
  const m = new Map();
  const k = (c, id) => `${c}\u0000${id}`;
  return {
    async get(c, id) { const v = m.get(k(c, id)); return v === undefined ? null : structuredClone(v); },
    async put(c, id, obj) { m.set(k(c, id), structuredClone(obj)); },
    async delete(c, id) { m.delete(k(c, id)); },
    async list(c) { return [...m.entries()].filter(([kk]) => kk.startsWith(`${c}\u0000`)).map(([, v]) => structuredClone(v)); },
    async clear() { m.clear(); },
  };
}

export function createIdbStore(dbName = 'kyrosia') {
  let dbp = null;
  const open = () => (dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(dbName, 1);
    r.onupgradeneeded = () => {
      const s = r.result.createObjectStore('records', { keyPath: ['c', 'id'] });
      s.createIndex('byCollection', 'c');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction('records', mode);
      const out = fn(t.objectStore('records'));
      t.oncomplete = () => res(out?.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  };
  return {
    async get(c, id) { const r = await tx('readonly', (s) => s.get([c, id])); return r ? r.v : null; },
    async put(c, id, obj) { await tx('readwrite', (s) => s.put({ c, id, v: obj })); },
    async delete(c, id) { await tx('readwrite', (s) => s.delete([c, id])); },
    async list(c) { const r = await tx('readonly', (s) => s.index('byCollection').getAll(c)); return (r ?? []).map((x) => x.v); },
    async clear() { await tx('readwrite', (s) => s.clear()); },
  };
}

// isGranted(consentId) -> boolean (sync). Supplied by ConsentService.
export function createDataService(store, { isGranted = () => false } = {}) {
  const def = (c) => {
    const d = COLLECTIONS[c];
    if (!d) throw new Error(`unregistered collection: ${c}`);
    return d;
  };
  const guardWrite = (c) => {
    const d = def(c);
    if (d.consent && !isGranted(d.consent)) throw new ConsentRequiredError(d.consent);
  };
  return {
    async get(c, id) { def(c); return store.get(c, id); },
    async list(c) { def(c); return store.list(c); },
    async put(c, id, obj) { guardWrite(c); return store.put(c, id, obj); },
    // deleting is always allowed (withdrawal must never block erasure)
    async delete(c, id) { def(c); return store.delete(c, id); },
    async clearCollection(c) { def(c); for (const r of await store.list(c)) await store.delete(c, r.id); },
    async eraseAll() { await store.clear(); },
    async exportAll() {
      const out = {};
      for (const c of Object.keys(COLLECTIONS)) out[c] = await store.list(c);
      return out;
    },
  };
}
