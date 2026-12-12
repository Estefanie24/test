// ConsentService (Role 12). Consents are per purpose, default OFF, stored locally with the text
// version and timestamp. isGranted() is synchronous (cache) so DataService can guard writes.
// Withdrawal stops new collection immediately; existing data stays until the user deletes it,
// and the UI offers that deletion at the moment of withdrawal.
import { CONSENTS, CONSENT_TEXT_VERSION } from './contracts.mjs';

const COL = 'kyrosia.consents';

export async function createConsentService(store, bus, { now = () => new Date().toISOString() } = {}) {
  const cache = new Map();
  for (const r of await store.list(COL)) cache.set(r.id, r);

  const isGranted = (id) => {
    const def = CONSENTS[id];
    if (!def || !def.available) return false;
    const r = cache.get(id);
    return !!(r && r.granted && r.version === CONSENT_TEXT_VERSION);
  };

  async function set(id, granted) {
    const def = CONSENTS[id];
    if (!def) throw new Error(`unknown consent: ${id}`);
    if (granted && !def.available) throw new Error(`consent not available in this build: ${id}`);
    const prev = cache.get(id);
    const rec = {
      id, granted: !!granted, version: CONSENT_TEXT_VERSION, updatedAt: now(),
      log: [...(prev?.log ?? []), { granted: !!granted, version: CONSENT_TEXT_VERSION, at: now() }].slice(-50),
    };
    await store.put(COL, id, rec);
    cache.set(id, rec);
    await bus?.emit('consent.changed', { id, granted: !!granted });
    return rec;
  }

  return {
    isGranted,
    set,
    get: (id) => cache.get(id) ?? null,
    list: () => Object.entries(CONSENTS).map(([id, def]) => ({ id, ...def, granted: isGranted(id), record: cache.get(id) ?? null })),
    reset: () => cache.clear(),
  };
}
