// Units handling for My Health (Chat 02). Canonical storage: cm, kg, %.
// Imperial is a display/entry convenience only; nothing imperial is stored as canonical.

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

export const TYPES = Object.freeze(['height', 'weight', 'body_fat_pct', 'fat_mass', 'muscle_mass', 'other']);
export const COMPOSITION_TYPES = Object.freeze(['body_fat_pct', 'fat_mass', 'muscle_mass', 'other']);
export const UNIT_SYSTEMS = Object.freeze(['metric', 'imperial']);

const ALLOWED_UNITS = {
  height: ['cm', 'in'],
  weight: ['kg', 'lb'],
  fat_mass: ['kg', 'lb'],
  muscle_mass: ['kg', 'lb'],
  body_fat_pct: ['%'],
};

export function allowedUnits(type) {
  return ALLOWED_UNITS[type] ?? null; // null => free text unit ("other")
}

export function canonicalUnit(type) {
  if (type === 'height') return 'cm';
  if (type === 'body_fat_pct') return '%';
  if (type === 'other') return null;
  return 'kg';
}

export const roundTo = (v, dp) => {
  const f = 10 ** dp;
  return Math.round((v + Number.EPSILON) * f) / f;
};

export const ftInToInches = (ft, inch) => ft * 12 + inch;

export function toCanonical(type, value, unit) {
  if (type === 'height') return unit === 'in' ? value * CM_PER_IN : value;
  if (type === 'weight' || type === 'fat_mass' || type === 'muscle_mass') {
    return unit === 'lb' ? value * KG_PER_LB : value;
  }
  return value;
}

export function displayUnit(type, system, storedUnit) {
  if (type === 'other') return storedUnit;
  if (type === 'body_fat_pct') return '%';
  if (type === 'height') return system === 'imperial' ? 'in' : 'cm';
  return system === 'imperial' ? 'lb' : 'kg';
}

export function fromCanonical(type, value, system) {
  if (system === 'imperial') {
    if (type === 'height') return value / CM_PER_IN;
    if (type === 'weight' || type === 'fat_mass' || type === 'muscle_mass') return value / KG_PER_LB;
  }
  return value;
}

// Display value rounded to 1 decimal (display only; stored value keeps 4 dp).
export function displayValue(type, canonicalValue, system, storedUnit) {
  return {
    value: roundTo(fromCanonical(type, canonicalValue, system), 1),
    unit: displayUnit(type, system, storedUnit),
  };
}

export function cmToFtIn(cm) {
  const totalIn = roundTo(cm / CM_PER_IN, 1);
  let ft = Math.floor(totalIn / 12);
  let inch = roundTo(totalIn - ft * 12, 1);
  if (inch >= 12) { ft += 1; inch = 0; }
  return { ft, inch };
}
