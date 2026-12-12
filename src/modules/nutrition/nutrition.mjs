// Nutrition Quest core (Role 03). Meal journal + collectible "brewing".
// Rules: no calories, no scores, no good/bad food labels, no health claims (nutrient notes only say
// what a food is a source of). Potions are fantasy
// collectibles; their display names are deliberately neutral (see DECISIONS: DR-03-002) even though
// the source art files carry functional names. Every brew succeeds; there is no failure state.

// Foods for the journal and the brew. `art` = Gemini image; null => placeholder `emoji` (or the initial)
// until the image exists (prompts in docs/GEMINI-PROMPTS.md). `group` orders the shelf.
// `nutrients` = what the food is a source of (macro + micro). Text in nut.fact.<id>.
// DRAFT nutrition content for professional review. Sources: USDA FoodData Central; NIH Office of
// Dietary Supplements fact sheets (see docs/NUTRITION-SOURCES.md). Describes nutrients, never health effects.
export const FOOD_GROUPS = Object.freeze(['protein', 'carb', 'fat', 'produce', 'dairy']);
const F = (id, group, nutrients, art = null, emoji = null) => Object.freeze({ id, group, nutrients, art, emoji });
export const INGREDIENTS = Object.freeze([
  F('chicken-breast', 'protein', ['protein', 'niacin'], 'assets/art/ingredients/chicken-breast.webp'),
  F('eggs', 'protein', ['protein', 'vitB12', 'choline'], 'assets/art/ingredients/organic-eggs.webp'),
  F('pork', 'protein', ['protein', 'thiamine'], null, '🥩'),
  F('fish', 'protein', ['protein', 'omega3', 'vitD'], null, '🐟'),
  F('beans', 'protein', ['protein', 'fibre', 'folate'], null, '🫘'),
  F('tofu', 'protein', ['protein', 'calcium'], null, '⬜'),
  F('rice', 'carb', ['carb'], null, '🍚'),
  F('pasta', 'carb', ['carb'], null, '🍝'),
  F('bread', 'carb', ['carb', 'fibre'], null, '🍞'),
  F('oats', 'carb', ['carb', 'fibre'], null, '🥣'),
  F('potato', 'carb', ['carb', 'potassium', 'vitC'], null, '🥔'),
  F('avocado-toast', 'carb', ['carb', 'fat', 'fibre'], 'assets/art/ingredients/avocado-toast.webp'),
  F('olive-oil', 'fat', ['fat', 'vitE'], 'assets/art/ingredients/extra-virgin-olive-oil.webp'),
  F('nuts', 'fat', ['fat', 'protein', 'fibre', 'vitE', 'magnesium'], 'assets/art/ingredients/magnesium-rich-nuts-almonds.webp'),
  F('avocado', 'fat', ['fat', 'fibre', 'potassium'], null, '🥑'),
  F('banana', 'produce', ['carb', 'potassium'], null, '🍌'),
  F('orange', 'produce', ['vitC'], null, '🍊'),
  F('lemon', 'produce', ['vitC'], null, '🍋'),
  F('apple', 'produce', ['carb', 'fibre'], null, '🍎'),
  F('carrot', 'produce', ['vitA'], null, '🥕'),
  F('broccoli', 'produce', ['vitC', 'vitK', 'fibre'], null, '🥦'),
  F('spinach', 'produce', ['vitK', 'folate', 'vitA'], null, '🥬'),
  F('tomato', 'produce', ['vitC', 'potassium'], null, '🍅'),
  F('chicory-root', 'produce', ['fibre'], 'assets/art/ingredients/prebiotic-root-chicory.webp'),
  F('milk', 'dairy', ['protein', 'calcium'], null, '🥛'),
  F('yogurt', 'dairy', ['protein', 'calcium'], null, '🫙'),
  F('cheese', 'dairy', ['protein', 'fat', 'calcium'], null, '🧀'),
]);

// Portion per food (v0.3). Amount is optional; when given it needs a unit.
export const PORTION_UNITS = Object.freeze(['cup', 'tbsp', 'tsp', 'g', 'ml', 'oz', 'piece', 'slice', 'handful', 'glass', 'serving']);
export const PORTION_MAX = 5000;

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
  // portions: { '<ingredientId>' | 'custom:<name>': { amount, unit } }, only for chosen foods
  const portions = {};
  const keys = new Set([...ids, ...custom.map((c) => `custom:${c}`)]);
  for (const [k, v] of Object.entries(input?.portions ?? {})) {
    if (!keys.has(k) || v == null || v.amount === '' || v.amount == null) continue;
    const amount = Number(v.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > PORTION_MAX || !PORTION_UNITS.includes(v.unit)) { errors.push({ field: 'portions', code: 'portion.invalid' }); continue; }
    portions[k] = { amount: Math.round(amount * 100) / 100, unit: v.unit };
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, record: { date, slot: input.slot, ingredientIds: ids, custom, note, portions } };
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

// Nutrient notes for the chosen foods (shown with the potion). Returns fact keys, no duplicates.
export const factKeys = (ingredientIds) => [...new Set(ingredientIds)].filter((id) => INGREDIENTS.some((x) => x.id === id)).map((id) => `nut.fact.${id}`);

// Which nutrient groups a set of foods covers (used by the brew note and the future Brew redesign).
export function coverage(ingredientIds) {
  const n = new Set(ingredientIds.flatMap((id) => INGREDIENTS.find((x) => x.id === id)?.nutrients ?? []));
  return { protein: n.has('protein'), carb: n.has('carb'), fat: n.has('fat'), micro: [...n].filter((x) => !['protein', 'carb', 'fat', 'fibre'].includes(x)) };
}
