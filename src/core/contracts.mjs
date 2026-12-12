// Kyrosia shared contracts (Role 11 data + events, Role 12 consents). Single source of truth:
// the app ENFORCES these at runtime (DataService refuses unregistered collections and class C writes
// without consent; EventBus refuses unknown events and unknown payload fields).
// Human-readable copies: contracts/DATA-MODEL.md, contracts/EVENTS.md, contracts/CONSENT-CATALOGUE.md.

export const CONTRACTS_VERSION = '1.0.0';

// Data classes. A = app settings, B = self-reported wellness, C = restricted health data.
export const DATA_CLASSES = Object.freeze({
  A: 'App settings and preferences',
  B: 'Self-reported wellness data',
  C: 'Restricted health data',
});

// Every collection the app may store. consent: consent id required before any write (class C).
export const COLLECTIONS = Object.freeze({
  'kyrosia.profile':               { dataClass: 'A', owner: '11', consent: null, key: 'singleton "me"' },
  'kyrosia.consents':              { dataClass: 'A', owner: '12', consent: null, key: 'consent id' },
  'kyrosia.dailycare.days':        { dataClass: 'B', owner: '11', consent: null, key: 'ISO date' },
  'kyrosia.achievements':          { dataClass: 'B', owner: '11', consent: null, key: 'achievement id or "counters"' },
  'kyrosia.garden.state':          { dataClass: 'B', owner: '04', consent: null, key: 'singleton "garden"' },
  'kyrosia.nutrition.meals':       { dataClass: 'B', owner: '03', consent: null, key: 'uuid' },
  'kyrosia.nutrition.brews':       { dataClass: 'B', owner: '03', consent: null, key: 'uuid' },
  'kyrosia.myhealth.measurements': { dataClass: 'C', owner: '02', consent: 'health.measurements.store', key: 'uuid' },
  'kyrosia.care.sessions':         { dataClass: 'C', owner: '10', consent: 'care.sessions.store', key: 'uuid' },
  // Shared model: finished activities reported by the Argyria pages (shared/kyrosia-gate.js).
  // Processed and deleted by the app on the next start. Holds only kind, source page and date.
  'kyrosia.inbox':                 { dataClass: 'B', owner: '11', consent: null, key: 'random id' },
});

// Typed events. Payload fields are an allow-list: any other field is rejected, so values of
// class C data can never travel on the bus. Types: 'string' | 'number' | 'boolean' | 'date' (YYYY-MM-DD).
export const EVENTS = Object.freeze({
  'dailycare.updated':           { owner: '11', fields: { date: 'date', field: 'string' } },
  'achievement.unlocked':        { owner: '11', fields: { id: 'string' } },
  'consent.changed':             { owner: '12', fields: { id: 'string', granted: 'boolean' } },
  'data.erased':                 { owner: '12', fields: { scope: 'string' } },
  'myhealth.measurement.added':  { owner: '02', fields: { id: 'string', type: 'string', date: 'date' } },
  'myhealth.measurement.updated':{ owner: '02', fields: { id: 'string', type: 'string', date: 'date' } },
  'myhealth.measurement.deleted':{ owner: '02', fields: { id: 'string', type: 'string', date: 'date' } },
  'nutrition.meal.logged':       { owner: '03', fields: { id: 'string', date: 'date' } },
  'nutrition.brew.completed':    { owner: '03', fields: { id: 'string', potionId: 'string', date: 'date' } },
  'garden.plant.grew':           { owner: '04', fields: { plantId: 'string', stage: 'number' } },
  'garden.seed.planted':         { owner: '04', fields: { plantId: 'string', species: 'string' } },
  'care.session.completed':      { owner: '10', fields: { id: 'string', exerciseId: 'string', date: 'date' } },
  'activity.completed':          { owner: '11', fields: { kind: 'string', source: 'string', date: 'date' } },
});

// Self-care actions that feed the Garden and achievements. Deliberately NOT included: any body
// measurement (weight, BMI, composition) and any amount threshold. Logging counts; outcomes never do.
// relax / mind / move come from the Argyria modules (Relaxation, Crystal Focus, Rhythm, Route Lab).
export const CARE_ACTIONS = Object.freeze(['water', 'sleep', 'steps', 'meal', 'brew', 'care_session', 'relax', 'mind', 'move']);
export const INBOX_KINDS = Object.freeze(['relax', 'mind', 'move']);

// Consent catalogue (Role 12). DRAFT wording, for professional/legal review. All default to OFF.
// available:false = listed so the user can see it exists, but the feature is not in this build.
export const CONSENT_TEXT_VERSION = 'draft-1';
export const CONSENTS = Object.freeze({
  'core.local.storage':        { owner: '12', dataClass: 'A/B', required: true,  available: true,  module: 'core' },
  'health.measurements.store': { owner: '12', dataClass: 'C',   required: false, available: true,  module: 'myhealth' },
  'care.sessions.store':       { owner: '12', dataClass: 'C',   required: false, available: true,  module: 'care' },
  'care.camera.live':          { owner: '12', dataClass: 'C',   required: false, available: true,  module: 'care' },
  'care.video.save':           { owner: '12', dataClass: 'C',   required: false, available: true,  module: 'care' },
  'care.video.share':          { owner: '12', dataClass: 'C',   required: false, available: true,  module: 'care' },
  'care.video.cloud':          { owner: '12', dataClass: 'C',   required: false, available: false, module: 'care' },
  // one motion permission for every activity and game (Nutrition brewing, Argyria, Game Lab)
  'motion.sensors':            { owner: '12', dataClass: 'B',   required: false, available: true,  module: 'shared' },
  'location.use':              { owner: '12', dataClass: 'C',   required: false, available: true,  module: 'route-lab' },
  'route.tracks.store':        { owner: '12', dataClass: 'C',   required: false, available: true,  module: 'route-lab' },
  'nutrition.video.save':      { owner: '12', dataClass: 'B',   required: false, available: false, module: 'nutrition' },
  'nutrition.video.share':     { owner: '12', dataClass: 'B',   required: false, available: false, module: 'nutrition' },
  'nutrition.video.cloud':     { owner: '12', dataClass: 'B',   required: false, available: false, module: 'nutrition' },
});

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
export function checkField(type, v) {
  if (type === 'date') return typeof v === 'string' && ISO_DATE.test(v);
  return typeof v === type && (type !== 'number' || Number.isFinite(v));
}

// Returns null when valid, otherwise an error string (never includes payload values).
export function validateEvent(type, payload) {
  const def = EVENTS[type];
  if (!def) return `unknown event ${type}`;
  if (!payload || typeof payload !== 'object') return `${type}: payload must be an object`;
  for (const k of Object.keys(payload)) if (!(k in def.fields)) return `${type}: field "${k}" not allowed`;
  for (const [k, t] of Object.entries(def.fields)) if (!checkField(t, payload[k])) return `${type}: field "${k}" must be ${t}`;
  return null;
}
