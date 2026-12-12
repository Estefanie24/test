// BMI = kg / m^2, calculated from the user's own height and weight entries. An indicator only.
// Deliberately NO category labels (underweight/overweight/...): neutral wording rule.

import { roundTo } from './units.mjs';

export function calcBmi(weightKg, heightCm) {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0) return null;
  const m = heightCm / 100;
  return roundTo(weightKg / (m * m), 1);
}

const byDate = (a, b) =>
  a.date < b.date ? -1 : a.date > b.date ? 1 : String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''));

// Height that applies on `date`: latest height on or before it; otherwise the earliest known height (flagged).
export function heightAt(date, heights) {
  if (!heights.length) return null;
  const sorted = [...heights].sort(byDate);
  let pick = null;
  for (const h of sorted) {
    if (h.date <= date) pick = h;
    else break;
  }
  return pick ? { height: pick, fromLater: false } : { height: sorted[0], fromLater: true };
}

// ageYears is optional (profile owner is Chat 11/Profile). MVP is 18+, so unknown age is treated as adult.
export function bmiSeries(weights, heights, { ageYears = null } = {}) {
  if (ageYears !== null && ageYears < 18) return { available: false, reason: 'under18', points: [] };
  if (!heights.length) return { available: false, reason: 'noHeight', points: [] };
  if (!weights.length) return { available: false, reason: 'noWeight', points: [] };
  const points = [...weights].sort(byDate).map((w) => {
    const h = heightAt(w.date, heights);
    return {
      date: w.date,
      value: calcBmi(w.value, h.height.value),
      weightId: w.id ?? null,
      heightId: h.height.id ?? null,
      heightFromLater: h.fromLater,
    };
  });
  return { available: true, reason: null, points };
}
