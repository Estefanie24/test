// Browser storage used by the Argyria and Game Lab pages (they predate Kyrosia's IndexedDB store).
// Listed here so "Export all my data" and "Delete all my data" cover them too, and so withdrawing
// "Save your walks" can delete the saved walks. This is the ONLY Kyrosia file allowed to touch
// localStorage (enforced by the privacy test).
export const LEGACY_KEYS = Object.freeze({
  walks: ['routeLabSavedWalksV1'],                                   // Route Lab (location data!)
  games: ['zr-motion', 'zr-name', 'aether-motion', 'aether-mute', 'aether-best',
          'billiards-best', 'billiards-mute', 'billiards-motion2'],
  prefixes: ['zr-best-'],                                            // Zone Runner best times per mode
});

const ls = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

function allKeys() {
  const s = ls(); if (!s) return [];
  const known = [...LEGACY_KEYS.walks, ...LEGACY_KEYS.games];
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (known.includes(k) || LEGACY_KEYS.prefixes.some((p) => k.startsWith(p))) out.push(k);
  }
  return out;
}

export function exportLegacy() {
  const s = ls(); const out = {};
  for (const k of allKeys()) { const v = s.getItem(k); try { out[k] = JSON.parse(v); } catch { out[k] = v; } }
  return out;
}
export function hasWalks() { const s = ls(); return !!(s && LEGACY_KEYS.walks.some((k) => s.getItem(k))); }
export function deleteWalks() { const s = ls(); if (s) LEGACY_KEYS.walks.forEach((k) => s.removeItem(k)); }
export function eraseLegacy() { const s = ls(); if (s) allKeys().forEach((k) => s.removeItem(k)); }
