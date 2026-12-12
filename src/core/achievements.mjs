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
  // v0.3: more achievements. Still cumulative, still about actions, never amounts or body outcomes.
  { id: 'first-calm',     icon: 'moon',   test: (c) => c.actions.relax >= 1 },
  { id: 'first-focus',    icon: 'crystal',test: (c) => c.actions.mind >= 1 },
  { id: 'first-move',     icon: 'star',   test: (c) => c.actions.move >= 1 },
  { id: 'all-kinds',      icon: 'bloom',  test: (c) => CARE_ACTIONS.every((k) => c.actions[k] >= 1) },
  { id: 'meals-10',       icon: 'leaf',   test: (c) => c.actions.meal >= 10 },
  { id: 'brews-10',       icon: 'flask',  test: (c) => c.actions.brew >= 10 },
  { id: 'care-sessions-5',icon: 'wave',   test: (c) => c.actions.care_session >= 5 },
  { id: 'calm-10',        icon: 'moon',   test: (c) => c.actions.relax >= 10 },
  { id: 'focus-10',       icon: 'crystal',test: (c) => c.actions.mind >= 10 },
  { id: 'move-10',        icon: 'star',   test: (c) => c.actions.move >= 10 },
  { id: 'drops-50',       icon: 'drop',   test: (c) => (c.garden.drops ?? 0) >= 50 },
  { id: 'drops-200',      icon: 'drop',   test: (c) => (c.garden.drops ?? 0) >= 200 },
  { id: 'first-luminous', icon: 'sun',    test: (c) => (c.garden.luminous ?? 0) >= 1 },
  { id: 'ten-blooms',     icon: 'garden', test: (c) => c.garden.blooms >= 10 },
  { id: 'care-days-14',   icon: 'star',   test: (c) => c.careDays >= 14 },
  { id: 'care-days-100',  icon: 'crystal',test: (c) => c.careDays >= 100 },
]);

const blankCounters = () => ({
  id: 'counters',
  actions: Object.fromEntries(CARE_ACTIONS.map((a) => [a, 0])),
  garden: { planted: 0, blooms: 0 },
  careDays: 0,
  careDates: null, // distinct dates with any care (v0.3; null = not migrated yet)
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
      if (!Array.isArray(c.careDates)) c.careDates = c.lastCareDate ? [c.lastCareDate] : [];
      if (!c.careDates.includes(date)) {
        // distinct days, in any order (earlier days can be logged too)
        if (c.lastCareDate && date > c.lastCareDate && dayDiff(c.lastCareDate, date) >= 7) c.returnedAfterBreak = true;
        c.careDates.push(date); c.careDays += 1;
        if (!c.lastCareDate || date > c.lastCareDate) c.lastCareDate = date;
      }
      await data.put(COL, 'counters', c);
      return evaluate(c);
    }),
    recordGarden: ({ planted = 0, blooms = 0, luminous = 0, drops = 0 }) => serial(async () => {
      const c = await counters();
      c.garden.planted += planted; c.garden.blooms += blooms; c.garden.luminous = (c.garden.luminous ?? 0) + luminous; c.garden.drops = (c.garden.drops ?? 0) + drops;
      await data.put(COL, 'counters', c);
      return evaluate(c);
    }),
    async unlocked() { return (await data.list(COL)).filter((r) => r.id !== 'counters'); },
    counters,
  };
}
