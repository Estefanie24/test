// Vitality Garden logic (Role 04). Pure functions, no clock, no randomness.
// NO-PUNISHMENT RULES (confirmed requirement):
//  - Nothing ever wilts, shrinks, dies or loses progress. There is no decay function in this file.
//  - Missing days changes nothing. There are no streaks.
//  - Growth comes from self-care ACTIONS (contracts.CARE_ACTIONS), never from body outcomes and
//    never from amounts. Each action kind counts at most once per day, so there is no pressure to do more.

import { CARE_ACTIONS } from '../../core/contracts.mjs';

export const SPECIES = Object.freeze(['moonpetal', 'tealfern', 'goldbloom', 'crystal-lily']);
// drops needed to REACH each stage index: 0 seed, 1 sprout, 2 bud, 3 bloom, 4 luminous
export const STAGE_AT = Object.freeze([0, 1, 3, 6, 10]);
export const STAGES = Object.freeze(['seed', 'sprout', 'bud', 'bloom', 'luminous']);
export const BLOOM_STAGE = 3;
export const MAX_PLOTS = 12;
export const LOG_DAYS = 400; // days kept in the per-day log (enough to block double counting)

export const initialGarden = () => ({ id: 'garden', plants: [], today: { date: null, kinds: [] }, totalDrops: 0, seq: 0 });

export const stageFor = (drops) => {
  let s = 0;
  for (let i = 0; i < STAGE_AT.length; i++) if (drops >= STAGE_AT[i]) s = i;
  return s;
};

// The plant that receives care: the oldest plant that is not yet luminous.
export const growingPlant = (g) => g.plants.find((p) => p.stage < STAGES.length - 1) ?? null;

export function plantSeed(g, species) {
  if (!SPECIES.includes(species)) return { ok: false, code: 'species.invalid', garden: g };
  if (g.plants.length >= MAX_PLOTS) return { ok: false, code: 'garden.full', garden: g };
  const id = `p${g.seq + 1}`;
  const garden = { ...g, seq: g.seq + 1, plants: [...g.plants, { id, species, drops: 0, stage: 0 }] };
  return { ok: true, garden, plantId: id };
}

// Returns { garden, counted, grew: [{plantId, stage}], bloomed: n }.
export function receiveCare(g, kind, date) {
  if (!CARE_ACTIONS.includes(kind)) return { garden: g, counted: false, grew: [], bloomed: 0 };
  // Per-day log so earlier days can be logged too (v0.3). `today` stays the most recent day.
  const logged = { ...(g.logged ?? {}) };
  if (g.today?.date && !logged[g.today.date]) logged[g.today.date] = g.today.kinds;
  const kinds = logged[date] ?? [];
  if (kinds.includes(kind)) return { garden: g, counted: false, grew: [], bloomed: 0 };
  logged[date] = [...kinds, kind];
  const dates = Object.keys(logged).sort();
  for (const d of dates.slice(0, Math.max(0, dates.length - LOG_DAYS))) delete logged[d];
  const newest = !g.today?.date || date >= g.today.date;
  const garden = { ...g, logged, today: newest ? { date, kinds: logged[date] } : g.today, totalDrops: g.totalDrops + 1, plants: g.plants.map((p) => ({ ...p })) };
  const target = growingPlant(garden);
  const grew = [];
  let bloomed = 0;
  if (target) {
    target.drops += 1;
    const s = stageFor(target.drops);
    if (s > target.stage) {
      if (target.stage < BLOOM_STAGE && s >= BLOOM_STAGE) bloomed += 1;
      target.stage = s;
      grew.push({ plantId: target.id, stage: s });
    }
  }
// With no growing plant the drop is still kept in totalDrops ("stored sunlight"); nothing is lost.
  return { garden, counted: true, grew, bloomed };
}
