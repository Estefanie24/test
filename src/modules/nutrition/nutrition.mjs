// Nutrition Quest core (Role 03). Meal journal + collectible "brewing".
// Rules: no calories, no scores, no good/bad food labels, no health claims. Potions are fantasy
// collectibles; their display names are deliberately neutral (see DECISIONS: DR-03-002) even though
// the source art files carry functional names. Every brew succeeds; there is no failure state.

export const INGREDIENTS = Object.freeze([
  { id: 'avocado-toast', art: 'assets/art/ingredients/avocado-toast.webp', tags: ['green', 'grain'] },
  { id: 'chicken-breast', art: 'assets/art/ingredients/chicken-breast.webp', tags: ['protein'] },
  { id: 'olive-oil', art: 'assets/art/ingredients/extra-virgin-olive-oil.webp', tags: ['green', 'gold'] },
  { id: 'nuts', art: 'assets/art/ingredients/magnesium-rich-nuts-almonds.webp', tags: ['crunch', 'gold'] },
  { id: 'eggs', art: 'assets/art/ingredients/organic-eggs.webp', tags: ['protein', 'gold'] },
  { id: 'chicory-root', art: 'assets/art/ingredients/prebiotic-root-chicory.webp', tags: ['root', 'green'] },
]);

// art null => code-drawn placeholder flask (source image failed clean-up; regeneration requested)
export const POTIONS = Object.freeze([
  { id: 'ruby-heart', art: 'assets/art/potions/cardiovascular-tonic.webp', hue: '#C0394B' },
  { id: 'moonlit', art: 'assets/art/potions/circadian-sleep-potion.webp', hue: '#4F5FB8' },
  { id: 'starlit', art: 'assets/art/potions/cognitive-focus-flask.webp', hue: '#3E56A8' },
  { id: 'pearl', art: 'assets/art/potions/collagen-joint-flask.webp', hue: '#D9D4C7' },
  { id: 'lavender-bloom', art: 'assets/art/potions/cortisol-calm-brew.webp', hue: '#A995E8' },
  { id: 'crystal-spring', art: 'assets/art/potions/electrolyte-hydration-flask.webp', hue: '#79BDEB' },
  { id: 'sunburst', art: 'assets/art/potions/glycemic-energy-flask.webp', hue: '#E9BD65' },
  { id: 'rootwood', art: 'assets/art/potions/gut-microbiome-tonic.webp', hue: '#5E7D3A' },
  { id: 'emerald-lantern', art: 'assets/art/potions/immune-shield-flask.webp', hue: '#2E9E6A' },
  { id: 'infinity', art: null, hue: '#A995E8' },
  { id: 'twin-vial', art: 'assets/art/potions/metabolic-balance-vial.webp', hue: '#35B8AE' },
  { id: 'amber', art: 'assets/art/potions/muscle-repair-flask.webp', hue: '#D9822B' },
]);

export const MEAL_SLOTS = Object.freeze(['breakfast', 'lunch', 'dinner', 'snack']);
export const BREW_SIZE = 3;
export const LIMITS = Object.freeze({ noteMax: 300, customMax: 5, customNameMax: 40 });

export function validateMeal(input, { today }) {
  const errors = [];
  const date = input?.date;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) errors.push({ field: 'date', code: 'date.invalid' });
  else if (date > today) errors.push({ field: 'date', code: 'date.future' });
  if (!MEAL_SLOTS.includes(input?.slot)) errors.push({ field: 'slot', code: 'slot.invalid' });
  const ids = Array.isArray(input?.ingredientIds) ? [...new Set(input.ingredientIds)] : [];
  if (ids.some((i) => !INGREDIENTS.find((x) => x.id === i))) errors.push({ field: 'ingredientIds', code: 'ingredient.invalid' });
  const custom = (Array.isArray(input?.custom) ? input.custom : []).map((s) => String(s).trim()).filter(Boolean);
  if (custom.length > LIMITS.customMax) errors.push({ field: 'custom', code: 'custom.tooMany' });
  if (custom.some((s) => s.length > LIMITS.customNameMax)) errors.push({ field: 'custom', code: 'custom.tooLong' });
  if (!ids.length && !custom.length) errors.push({ field: 'ingredientIds', code: 'meal.empty' });
  const note = typeof input?.note === 'string' ? input.note.trim() : '';
  if (note.length > LIMITS.noteMax) errors.push({ field: 'note', code: 'note.tooLong' });
  if (errors.length) return { ok: false, errors };
  return { ok: true, record: { date, slot: input.slot, ingredientIds: ids, custom, note } };
}

const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

// Deterministic: same ingredients + same collection -> same potion. Prefers potions not yet collected,
// so every brew can add something new until the whole set is collected.
export function brewResult(ingredientIds, collectedIds = []) {
  const key = [...ingredientIds].sort().join('+');
  const start = hash(key) % POTIONS.length;
  for (let i = 0; i < POTIONS.length; i++) {
    const p = POTIONS[(start + i) % POTIONS.length];
    if (!collectedIds.includes(p.id)) return { potion: p, isNew: true };
  }
  return { potion: POTIONS[start], isNew: false };
}

// Stirring progress. Input: motion samples (|acceleration| minus gravity, m/s^2) or taps.
// Progress only ever goes up; there is no timer and no failure.
export function createStirrer({ target = 100 } = {}) {
  let energy = 0;
  return {
    motion(magnitude) { if (Number.isFinite(magnitude) && magnitude > 1.2) energy += Math.min(magnitude, 12) * 0.6; return this.progress(); },
    tap() { energy += 9; return this.progress(); },
    progress() { return Math.min(1, energy / target); },
    done() { return energy >= target; },
  };
}
