// Achievements (Role 11). MVP: achievements only, no XP, no levels, no streaks.
// Rules: unlocked achievements are never removed; nothing is lost by missing days; no achievement
// depends on a body outcome (weight, BMI, composition) or on reaching an amount (ml, hours, steps).
// "Care days" are counted as DISTINCT days, never consecutive ones.
import { CARE_ACTIONS } from './contracts.mjs';

const COL = 'kyrosia.achievements';

export const ACHIEVEMENTS = Object.freeze([
  { id: 'first-drop',     icon: 'drop',   test: (c) => c.actions.water >= 1 },
  { id: 'first-rest',     icon: 'moon',   test: (c) => c.actions.sleep >= 1 },
  { id: 'first-steps',    icon: 'path',   test: (c) => c.actions.steps >= 1 },
  { id: 'first-meal',     icon: 'leaf',   test: (c) => c.actions.meal >= 1 },
  { id: 'first-brew',     icon: 'flask',  test: (c) => c.actions.brew >= 1 },
  { id: 'gentle-mover',   icon: 'wave',   test: (c) => c.actions.care_session >= 1 },
  { id: 'first-seed',     icon: 'seed',   test: (c) => c.garden.planted >= 1 },
  { id: 'first-bloom',    icon: 'bloom',  test: (c) => c.garden.blooms >= 1 },
  { id: 'five-blooms',    icon: 'garden', test: (c) => c.garden.blooms >= 5 },
  { id: 'care-days-7',    icon: 'star',   test: (c) => c.careDays >= 7 },
  { id: 'care-days-30',   icon: 'crystal',test: (c) => c.careDays >= 30 },
  { id: 'welcome-back',   icon: 'sun',    test: (c) => c.returnedAfterBreak },
]);

const blankCounters = () => ({
  id: 'counters',
  actions: Object.fromEntries(CARE_ACTIONS.map((a) => [a, 0])),
  garden: { planted: 0, blooms: 0 },
  careDays: 0,
  lastCareDate: null,
  returnedAfterBreak: false,
});

const dayDiff = (a, b) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;

export function createAchievements(data, bus, { now = () => new Date().toISOString() } = {}) {
  async function counters() { return { ...blankCounters(), ...((await data.get(COL, 'counters')) ?? {}) }; }

  async function evaluate(c) {
    const fresh = [];
    for (const a of ACHIEVEMENTS) {
      if (!a.test(c)) continue;
      if (await data.get(COL, a.id)) continue;
      await data.put(COL, a.id, { id: a.id, unlockedAt: now() });
      fresh.push(a.id);
      await bus.emit('achievement.unlocked', { id: a.id });
    }
    return fresh;
  }

  // All counter updates run one after another (several listeners can fire in the same tick).
  let chain = Promise.resolve();
  const serial = (fn) => { const r = chain.then(fn); chain = r.catch(() => {}); return r; };

  return {
    recordAction: (action, date) => serial(async () => {
      if (!CARE_ACTIONS.includes(action)) throw new Error(`not a care action: ${action}`);
      const c = await counters();
      c.actions[action] = (c.actions[action] ?? 0) + 1;
      if (c.lastCareDate !== date) {
        if (c.lastCareDate && dayDiff(c.lastCareDate, date) >= 7) c.returnedAfterBreak = true;
        if (!c.lastCareDate || date > c.lastCareDate) { c.careDays += 1; c.lastCareDate = date; }
      }
      await data.put(COL, 'counters', c);
      return evaluate(c);
    }),
    recordGarden: ({ planted = 0, blooms = 0 }) => serial(async () => {
      const c = await counters();
      c.garden.planted += planted; c.garden.blooms += blooms;
      await data.put(COL, 'counters', c);
      return evaluate(c);
    }),
    async unlocked() { return (await data.list(COL)).filter((r) => r.id !== 'counters'); },
    counters,
  };
}
