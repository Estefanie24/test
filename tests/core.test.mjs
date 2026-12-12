// Kyrosia shared services + module logic tests (Role 13). Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { COLLECTIONS, EVENTS, CONSENTS, CARE_ACTIONS, validateEvent } from '../src/core/contracts.mjs';
import { createEventBus } from '../src/core/events.mjs';
import { createMemoryStore, createDataService, ConsentRequiredError } from '../src/core/data.mjs';
import { createConsentService } from '../src/core/consent.mjs';
import { createDailyCare } from '../src/core/dailycare.mjs';
import { createAchievements, ACHIEVEMENTS } from '../src/core/achievements.mjs';
import * as G from '../src/modules/garden/garden.mjs';
import * as N from '../src/modules/nutrition/nutrition.mjs';
import * as F from '../src/modules/care/feedback.mjs';
import { simulatedFigure } from '../src/modules/care/pose-engine.mjs';
import { createRepo } from '../src/modules/myhealth/core/index.mjs';
import en from '../src/i18n/en.mjs';
import es from '../src/i18n/es.mjs';
import zhTW from '../src/i18n/zh-TW.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function services() {
  const store = createMemoryStore();
  const bus = createEventBus();
  const consent = await createConsentService(store, bus);
  const data = createDataService(store, { isGranted: consent.isGranted });
  return { store, bus, consent, data, dailycare: createDailyCare(data, bus), achievements: createAchievements(data, bus) };
}

// ---------- contracts / bus ----------
test('events: unknown events and extra fields are rejected (no values of class C on the bus)', async () => {
  const bus = createEventBus();
  await assert.rejects(bus.emit('nope', {}));
  await assert.rejects(bus.emit('myhealth.measurement.added', { id: 'a', type: 'weight', date: '2026-01-01', value: 70 }), /not allowed/);
  await assert.rejects(bus.emit('dailycare.updated', { date: '2026/01/01', field: 'water' }), /must be date/);
  let got = null; bus.on('dailycare.updated', (p) => { got = p; });
  await bus.emit('dailycare.updated', { date: '2026-01-01', field: 'water' });
  assert.deepEqual(got, { date: '2026-01-01', field: 'water' });
  assert.equal(validateEvent('care.session.completed', { id: 'x', exerciseId: 'mini-squat', date: '2026-01-02' }), null);
});

test('events: a failing listener does not break the emitter or other listeners', async () => {
  const bus = createEventBus(); let n = 0;
  bus.on('consent.changed', () => { throw new Error('boom'); }); bus.on('consent.changed', () => { n += 1; });
  await bus.emit('consent.changed', { id: 'x', granted: true });
  assert.equal(n, 1);
});

test('contracts: every class C collection names an existing consent; no event field carries a value', () => {
  for (const [c, d] of Object.entries(COLLECTIONS)) if (d.dataClass === 'C') assert.ok(CONSENTS[d.consent], c);
  for (const [e, d] of Object.entries(EVENTS)) for (const f of Object.keys(d.fields)) assert.ok(!/value|weight|bmi|kg|ml|steps|hours/i.test(f), `${e}.${f}`);
});

// ---------- data + consent ----------
test('data: unregistered collection refused; class C write needs consent; delete always allowed', async () => {
  const s = await services();
  await assert.rejects(s.data.put('kyrosia.nope', 'x', {}), /unregistered/);
  await assert.rejects(s.data.put('kyrosia.myhealth.measurements', 'a', { id: 'a' }), ConsentRequiredError);
  await s.consent.set('health.measurements.store', true);
  await s.data.put('kyrosia.myhealth.measurements', 'a', { id: 'a' });
  await s.consent.set('health.measurements.store', false);
  await assert.rejects(s.data.put('kyrosia.myhealth.measurements', 'b', { id: 'b' }), ConsentRequiredError);
  await s.data.delete('kyrosia.myhealth.measurements', 'a');
  assert.equal((await s.data.list('kyrosia.myhealth.measurements')).length, 0);
});

test('consent: defaults off; unavailable consents (cloud) cannot be granted; log kept; event emitted', async () => {
  const s = await services();
  for (const id of Object.keys(CONSENTS)) assert.equal(s.consent.isGranted(id), false);
  await assert.rejects(s.consent.set('care.video.cloud', true), /not available/);
  let ev = null; s.bus.on('consent.changed', (p) => { ev = p; });
  await s.consent.set('care.video.save', true); await s.consent.set('care.video.save', false);
  assert.deepEqual(ev, { id: 'care.video.save', granted: false });
  assert.equal(s.consent.get('care.video.save').log.length, 2);
  // the three video consents are independent
  await s.consent.set('care.video.share', true);
  assert.equal(s.consent.isGranted('care.video.save'), false);
  assert.equal(s.consent.isGranted('care.video.share'), true);
});

test('consent survives restart (reloaded from storage)', async () => {
  const store = createMemoryStore();
  const c1 = await createConsentService(store, createEventBus());
  await c1.set('care.camera.live', true);
  const c2 = await createConsentService(store, createEventBus());
  assert.equal(c2.isGranted('care.camera.live'), true);
});

test('My Health repo works on the real DataService and is blocked without consent', async () => {
  const s = await services();
  const repo = createRepo(s.data, { today: () => '2026-12-01' });
  await assert.rejects(repo.add({ type: 'weight', value: '70', unit: 'kg', date: '2026-11-30', source: 'manual' }), ConsentRequiredError);
  await s.consent.set('health.measurements.store', true);
  const r = await repo.add({ type: 'weight', value: '70', unit: 'kg', date: '2026-11-30', source: 'manual' });
  assert.equal(r.ok, true);
});

// ---------- DailyCare ----------
test('dailycare: water adds/undo floors at 0, sleep and steps validated, events carry no values', async () => {
  const s = await services(); const evs = [];
  s.bus.on('dailycare.updated', (p) => evs.push(p));
  assert.equal((await s.dailycare.addWater('2026-12-01', 250)).record.waterMl, 250);
  assert.equal((await s.dailycare.addWater('2026-12-01', -500)).record.waterMl, 0);
  assert.equal((await s.dailycare.addWater('2026-12-01', 20000)).ok, false);
  assert.equal((await s.dailycare.setSleep('2026-12-01', 25)).ok, false);
  assert.equal((await s.dailycare.setSleep('2026-12-01', 7.4)).record.sleepHours, 7.5);
  assert.equal((await s.dailycare.setSteps('2026-12-01', 12.5)).ok, false);
  assert.equal((await s.dailycare.setSteps('2026-12-01', 4200)).record.steps, 4200);
  assert.ok(evs.every((e) => Object.keys(e).join() === 'date,field'));
});

// ---------- achievements ----------
test('achievements: unlock once, never removed; care days are DISTINCT days, not streaks', async () => {
  const s = await services();
  assert.deepEqual(await s.achievements.recordAction('water', '2026-01-01'), ['first-drop']);
  assert.deepEqual(await s.achievements.recordAction('water', '2026-01-01'), []);
  for (const d of ['2026-01-03', '2026-01-10', '2026-01-11', '2026-02-01', '2026-03-05', '2026-03-06']) await s.achievements.recordAction('sleep', d);
  const ids = (await s.achievements.unlocked()).map((a) => a.id);
  assert.ok(ids.includes('care-days-7'), 'seven non-consecutive days unlock care-days-7');
  assert.ok(ids.includes('welcome-back'), 'returning after a break is celebrated');
  assert.ok(ids.includes('first-drop'), 'nothing is ever removed');
});

test('achievements: concurrent updates are not lost', async () => {
  const s = await services();
  await Promise.all([s.achievements.recordAction('water', '2026-01-01'), s.achievements.recordGarden({ planted: 1 }), s.achievements.recordAction('meal', '2026-01-01')]);
  const c = await s.achievements.counters();
  assert.equal(c.actions.water, 1); assert.equal(c.actions.meal, 1); assert.equal(c.garden.planted, 1);
});

test('achievements: no achievement can depend on a body outcome or an amount', () => {
  const src = readFileSync(join(root, 'src/core/achievements.mjs'), 'utf8');
  const tests = src.slice(src.indexOf('ACHIEVEMENTS'), src.indexOf('const blankCounters'));
  assert.ok(!/weight|bmi|fat_|muscle|waterMl|sleepHours|day\.steps|\bxp\b|level|streak/i.test(tests));
  assert.equal(ACHIEVEMENTS.length, new Set(ACHIEVEMENTS.map((a) => a.id)).size);
});

// ---------- garden ----------
test('garden: no decay — any number of missed days changes nothing', () => {
  let g = G.plantSeed(G.initialGarden(), 'moonpetal').garden;
  g = G.receiveCare(g, 'water', '2026-01-01').garden;
  const before = JSON.stringify(g.plants);
  // there is simply no API that removes progress; time passing without care is a no-op
  assert.ok(!/wilt|decay|die|shrink|lose|penal/i.test(Object.keys(G).join(' ')));
  assert.equal(JSON.stringify(g.plants), before);
  g = G.receiveCare(g, 'sleep', '2027-06-01').garden; // a year later
  assert.equal(g.plants[0].drops, 2);
});

test('garden: each care kind counts once per day; unknown kinds and body data are ignored', () => {
  let g = G.plantSeed(G.initialGarden(), 'tealfern').garden;
  const a = G.receiveCare(g, 'water', '2026-01-01'); assert.equal(a.counted, true); g = a.garden;
  assert.equal(G.receiveCare(g, 'water', '2026-01-01').counted, false);
  assert.equal(G.receiveCare(g, 'weight', '2026-01-01').counted, false);
  assert.equal(G.receiveCare(g, 'bmi', '2026-01-01').counted, false);
  assert.equal(G.receiveCare(g, 'water', '2026-01-02').counted, true);
  assert.ok(!CARE_ACTIONS.some((k) => /weight|bmi|fat|muscle|height/.test(k)));
});

test('garden: stages progress seed→luminous, bloom reported once, then next plant grows', () => {
  let g = G.plantSeed(G.initialGarden(), 'goldbloom').garden;
  let blooms = 0; let day = 1;
  for (let i = 0; i < 10; i++) { const r = G.receiveCare(g, CARE_ACTIONS[i % 6], `2026-01-${String(day).padStart(2, '0')}`); if (i % 6 === 5) day++; g = r.garden; blooms += r.bloomed; }
  assert.equal(g.plants[0].stage, 4); assert.equal(blooms, 1);
  assert.equal(G.growingPlant(g), null);
  const r = G.receiveCare(g, 'meal', '2026-02-01'); assert.equal(r.counted, true); assert.equal(r.garden.totalDrops, 11); // stored, not lost
  g = G.plantSeed(r.garden, 'moonpetal').garden;
  assert.equal(G.growingPlant(g).species, 'moonpetal');
  assert.equal(G.plantSeed(g, 'cactus').ok, false);
});

// ---------- nutrition ----------
test('nutrition: meal validation; no calorie or score fields exist', () => {
  assert.equal(N.validateMeal({ date: '2026-01-01', slot: 'lunch', ingredientIds: ['eggs'] }, { today: '2026-01-02' }).ok, true);
  assert.equal(N.validateMeal({ date: '2026-01-03', slot: 'lunch', ingredientIds: ['eggs'] }, { today: '2026-01-02' }).ok, false);
  assert.equal(N.validateMeal({ date: '2026-01-01', slot: 'lunch' }, { today: '2026-01-02' }).errors[0].code, 'meal.empty');
  assert.equal(N.validateMeal({ date: '2026-01-01', slot: 'brunch', custom: ['rice'] }, { today: '2026-01-02' }).ok, false);
  const r = N.validateMeal({ date: '2026-01-01', slot: 'snack', custom: ['rice', ' '] }, { today: '2026-01-02' });
  assert.deepEqual(r.record.custom, ['rice']);
  assert.ok(!/calor|kcal|score|healthy|unhealthy|bad|good/i.test(JSON.stringify(r.record)));
});

test('nutrition: brewing is deterministic, never fails, and eventually collects every potion', () => {
  assert.deepEqual(N.brewResult(['eggs', 'nuts', 'olive-oil']), N.brewResult(['olive-oil', 'eggs', 'nuts']));
  const got = [];
  for (let i = 0; i < N.POTIONS.length; i++) got.push(N.brewResult(['eggs', 'nuts', 'olive-oil'], got).potion.id);
  assert.equal(new Set(got).size, N.POTIONS.length);
  assert.equal(N.brewResult(['eggs', 'nuts', 'olive-oil'], got).isNew, false);
  const s = N.createStirrer(); for (let i = 0; i < 12; i++) s.tap(); assert.equal(s.done(), true);
  const m = N.createStirrer(); m.motion(0.5); assert.equal(m.progress(), 0); m.motion(NaN); assert.equal(m.progress(), 0);
});

test('nutrition: potion display names make no health claims', () => {
  for (const p of N.POTIONS) for (const L of [en, es]) {
    assert.ok(!/cardio|immun|glyc|metabol|cortisol|collagen|muscle|gut|longevity|repair|electrolyte|sleep|focus|calm|inmun|músculo|sueño/i.test(L[`nut.potion.${p.id}`]), p.id);
  }
});

// ---------- rehab feedback ----------
test('feedback: green/yellow/red per draft thresholds; low visibility is UNKNOWN, never red', () => {
  const e = (ex, a, opts) => F.evaluateFrame(ex, simulatedFigure(a), opts).status;
  assert.equal(e('side-arm-raise', { arm: 80 }), 'green');
  assert.equal(e('side-arm-raise', { arm: 110 }), 'yellow');
  assert.equal(e('side-arm-raise', { arm: 140 }), 'red');
  assert.equal(e('side-arm-raise', { arm: 80, lean: 20 }), 'red');
  assert.equal(e('mini-squat', { knee: 140 }), 'green');
  assert.equal(e('mini-squat', { knee: 100 }), 'yellow');
  assert.equal(e('mini-squat', { knee: 80 }), 'red');
  assert.equal(e('standing-march', { hip: 120 }), 'green');
  assert.equal(e('standing-march', { hip: 120, lean: 25 }), 'red');
  assert.equal(e('side-arm-raise', { arm: 80, side: 'right' }, { side: 'right' }), 'green');
  const lm = simulatedFigure({ arm: 140 }); lm[11].visibility = 0.1;
  assert.equal(F.evaluateFrame('side-arm-raise', lm).status, 'unknown');
  assert.equal(F.evaluateFrame('side-arm-raise', null).status, 'unknown');
  assert.throws(() => F.evaluateFrame('nope', lm));
});

test('feedback: angle helper', () => {
  assert.equal(Math.round(F.angleDeg({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })), 90);
  assert.equal(Math.round(F.angleDeg({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })), 180);
  assert.ok(Number.isNaN(F.angleDeg({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })));
});

test('feedback smoother: red shows immediately; other changes need 3 frames', () => {
  const s = F.createSmoother({ hold: 3 });
  assert.equal(s({ status: 'green' }).status, 'unknown');
  assert.equal(s({ status: 'green' }).status, 'unknown');
  assert.equal(s({ status: 'green' }).status, 'green');
  assert.equal(s({ status: 'red' }).status, 'red');
  assert.equal(s({ status: 'green' }).status, 'red');
});

test('rep counter: counts full reps with hysteresis; a rep with a red frame is not counted (nothing subtracted)', () => {
  const rc = F.createRepCounter('side-arm-raise');
  const step = (arm) => rc.update(F.evaluateFrame('side-arm-raise', simulatedFigure({ arm })));
  for (const a of [10, 40, 70, 85, 60, 30, 15]) step(a);
  assert.equal(rc.reps, 1);
  for (const a of [10, 70, 140, 70, 15]) step(a);
  assert.equal(rc.reps, 1);
  for (const a of [10, 75, 15]) step(a);
  assert.equal(rc.reps, 2);
});

// ---------- i18n ----------
// Base language is English; Spanish covers only what the user asks to translate (D-031).
// Missing Spanish keys fall back to English at runtime, so they are allowed here.
test('i18n: every translated key (es, zh-TW) exists in English with the same placeholders', () => {
  for (const [name, L] of [['es', es], ['zh-TW', zhTW]]) {
    const ks = Object.keys(L);
    assert.deepEqual(ks.filter((k) => !(k in en)), [], `${name} has keys en lacks`);
    for (const k of ks) assert.deepEqual((L[k].match(/\{\w+\}/g) ?? []).sort(), (en[k].match(/\{\w+\}/g) ?? []).sort(), `${name}: ${k}`);
  }
});

test('i18n zh-TW: every permission the user can grant is translated', () => {
  for (const id of Object.keys(CONSENTS)) for (const part of ['title', 'text']) assert.ok(`consent.${id}.${part}` in zhTW, `zh-TW missing consent.${id}.${part}`);
  for (const k of ['ob.age', 'ob.notMedical', 'privacy.noEncryption', 'settings.eraseBody']) assert.ok(k in zhTW, k);
});

test('i18n: a missing Spanish text falls back to English, never to an empty string', async () => {
  const { createI18n } = await import('../src/core/i18n.mjs');
  const t = createI18n('es');
  for (const k of Object.keys(en)) assert.ok(t(k).length > 0, k);
  assert.equal(createI18n().lang(), 'en');
});

test('i18n: every key used in code exists (static keys + generated families)', () => {
  const files = [];
  const walk = (p) => { for (const f of readdirSync(p)) { const fp = join(p, f); if (statSync(fp).isDirectory()) { if (f !== 'i18n') walk(fp); } else if (fp.endsWith('.mjs')) files.push(fp); } };
  walk(join(root, 'src'));
  const keys = new Set();
  for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/\bt\('([a-z][\w.-]+)'/g)) keys.add(m[1]);
  const fam = [
    ...Object.keys(CONSENTS).flatMap((id) => [`consent.${id}.title`, `consent.${id}.text`]),
    ...ACHIEVEMENTS.flatMap((a) => [`ach.${a.id}.name`, `ach.${a.id}.how`]),
    ...[0, 1, 2, 3, 4].map((s) => `garden.stage.${s}`), ...G.SPECIES.map((s) => `garden.species.${s}`), ...CARE_ACTIONS.map((k) => `garden.kind.${k}`),
    ...N.POTIONS.map((p) => `nut.potion.${p.id}`), ...N.INGREDIENTS.map((i) => `nut.ing.${i.id}`), ...N.MEAL_SLOTS.map((s) => `nut.slot.${s}`),
    ...['date.invalid', 'date.future', 'slot.invalid', 'ingredient.invalid', 'custom.tooMany', 'custom.tooLong', 'meal.empty', 'note.tooLong'].map((c) => `nut.err.${c}`),
    ...['water.invalid', 'water.tooMuch', 'sleep.invalid', 'steps.invalid'].map((c) => `dc.err.${c}`),
    ...Object.keys(F.EXERCISES).flatMap((x) => [`care.ex.${x}`, `care.ex.${x}.how`]),
    ...['green', 'yellow', 'red', 'unknown'].flatMap((s) => [`care.legend.${s}`, `care.legend.short.${s}`]),
    ...['fine', 'tired', 'pain'].flatMap((f) => [`care.feel.${f}`, `care.feel.${f}.reply`]),
    ...['stepBack', 'keepGoing', 'standTall', 'armTooHigh', 'armLower', 'armLong', 'niceHeight', 'tooDeep', 'chestUp', 'noDeeper', 'niceDepth', 'holdSupport', 'kneeLower', 'niceLift'].map((c) => `cue.${c}`),
    ...['home', 'wellness', 'nutrition', 'garden', 'care', 'myhealth', 'settings'].map((r) => `nav.${r}`),
    ...['motion-lab', 'rhythm', 'route-lab', 'crystal-focus', 'relaxation'].map((m) => `wellness.${m}`),
    ...['journal', 'brew', 'collection'].map((v) => `nut.tab.${v}`), ...['overview', 'add', 'history', 'charts', 'export'].map((v) => `mh.tab.${v}`),
    ...['species.invalid', 'garden.full'].map((c) => `garden.err.${c}`),
  ];
  // every cue the engine can produce
  const engineSrc = readFileSync(join(root, 'src/modules/care/feedback.mjs'), 'utf8');
  for (const m of engineSrc.matchAll(/'(cue\.\w+)'/g)) keys.add(m[1]);
  for (const k of [...keys, ...fam]) assert.ok(k in en, `missing en key: ${k}`);
});

// ---------- privacy ----------
test('privacy: no third-party URLs, no analytics, no console logging of data in app code', () => {
  const files = [];
  const walk = (p) => { for (const f of readdirSync(p)) { const fp = join(p, f); statSync(fp).isDirectory() ? walk(fp) : fp.endsWith('.mjs') && files.push(fp); } };
  walk(join(root, 'src'));
  for (const f of files) {
    const code = readFileSync(f, 'utf8');
    // Only the Credits page may contain external URLs, and only as plain links the user can open.
    if (!f.endsWith('credits/ui.mjs')) assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(code), `${f} contains an external URL`);
    assert.ok(!/console\.|sendBeacon|WebSocket|XMLHttpRequest|google-analytics|gtag\(/.test(code), `${f} has a forbidden call`);
    if (!f.endsWith('legacy-storage.mjs')) assert.ok(!/localStorage/.test(code), `${f} uses localStorage`);
    const fetches = [...code.matchAll(/fetch\(([^)]*)\)/g)].map((m) => m[1]);
    for (const a of fetches) assert.ok(/MP_BASE/.test(a), `${f}: fetch outside the vendored same-origin pose files: ${a}`);
  }
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.ok(/connect-src 'self'/.test(html) && /default-src 'self'/.test(html), 'CSP must restrict connections to self');
});

// ---------- shared model ----------
test('shared model: inbox kinds are care actions; activity events carry no values', () => {
  for (const k of ['relax', 'mind', 'move']) assert.ok(CARE_ACTIONS.includes(k));
  assert.equal(validateEvent('activity.completed', { kind: 'relax', source: 'relaxation-sanctuary', date: '2026-12-01' }), null);
  assert.match(validateEvent('activity.completed', { kind: 'relax', source: 'x', date: '2026-12-01', minutes: 5 }), /not allowed/);
  assert.equal(COLLECTIONS['kyrosia.inbox'].dataClass, 'B');
});

test('consents: location and saved walks are class C, off by default, separate from motion', async () => {
  const s = await services();
  for (const id of ['location.use', 'route.tracks.store', 'motion.sensors']) { assert.ok(CONSENTS[id]); assert.equal(s.consent.isGranted(id), false); }
  assert.equal(CONSENTS['location.use'].dataClass, 'C');
  assert.equal(CONSENTS['route.tracks.store'].dataClass, 'C');
  await s.consent.set('location.use', true);
  assert.equal(s.consent.isGranted('route.tracks.store'), false);
});

test('dailycare: steps keep their source (typed in vs Route Lab sensor estimate)', async () => {
  const s = await services();
  assert.equal((await s.dailycare.setSteps('2026-12-01', 3000)).record.stepsSource, 'manual');
  assert.equal((await s.dailycare.setSteps('2026-12-01', 4100, { source: 'route-lab' })).record.stepsSource, 'route-lab');
  assert.equal((await s.dailycare.setSteps('2026-12-01', 10, { source: 'fitbit' })).ok, false);
});

test('garden: Argyria activities grow the garden like other care actions', () => {
  let g = G.plantSeed(G.initialGarden(), 'moonpetal').garden;
  for (const k of ['relax', 'mind', 'move']) { const r = G.receiveCare(g, k, '2026-12-01'); assert.equal(r.counted, true); g = r.garden; }
  assert.equal(G.receiveCare(g, 'relax', '2026-12-01').counted, false);
});

// ---------- v0.3 ----------
test('v0.3 garden: an earlier day counts once and does not replace today', () => {
  let g = G.initialGarden();
  g = G.receiveCare(g, 'water', '2026-12-12').garden;
  const past = G.receiveCare(g, 'water', '2026-12-10');
  assert.equal(past.counted, true); g = past.garden;
  assert.equal(g.today.date, '2026-12-12');
  assert.equal(G.receiveCare(g, 'water', '2026-12-10').counted, false);
  assert.equal(G.receiveCare(g, 'water', '2026-12-12').counted, false);
  // old gardens (no per-day log yet) keep their today
  const old = { ...G.initialGarden(), today: { date: '2026-12-01', kinds: ['sleep'] } };
  assert.equal(G.receiveCare(old, 'sleep', '2026-12-01').counted, false);
});

test('v0.3 achievements: distinct care days in any order, new achievements unlock', async () => {
  const s = await services();
  await s.achievements.recordAction('water', '2026-12-12');
  await s.achievements.recordAction('water', '2026-12-10');
  await s.achievements.recordAction('sleep', '2026-12-10');
  const c = await s.achievements.counters();
  assert.equal(c.careDays, 2);
  await s.achievements.recordAction('relax', '2026-12-12');
  await s.achievements.recordGarden({ drops: 50 });
  const ids = (await s.achievements.unlocked()).map((a) => a.id);
  assert.ok(ids.includes('first-calm') && ids.includes('drops-50'));
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length);
  for (const a of ACHIEVEMENTS) { assert.ok(en[`ach.${a.id}.name`] && en[`ach.${a.id}.how`], a.id); }
});

test('v0.3 nutrition: portions per food, nutrient notes, coverage', () => {
  const ok = N.validateMeal({ date: '2026-12-01', slot: 'lunch', ingredientIds: ['eggs', 'rice'], custom: ['salad'],
    portions: { eggs: { amount: 2, unit: 'piece' }, 'custom:salad': { amount: 0.5, unit: 'cup' }, rice: { amount: '', unit: 'cup' }, nuts: { amount: 1, unit: 'cup' } } }, { today: '2026-12-02' });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.record.portions, { eggs: { amount: 2, unit: 'piece' }, 'custom:salad': { amount: 0.5, unit: 'cup' } });
  const bad = N.validateMeal({ date: '2026-12-01', slot: 'lunch', ingredientIds: ['eggs'], portions: { eggs: { amount: -1, unit: 'cup' } } }, { today: '2026-12-02' });
  assert.equal(bad.errors[0].code, 'portion.invalid');
  assert.equal(N.validateMeal({ date: '2026-12-01', slot: 'lunch', ingredientIds: ['eggs'], portions: { eggs: { amount: 1, unit: 'bucket' } } }, { today: '2026-12-02' }).ok, false);
  for (const f of N.INGREDIENTS) {
    assert.ok(en[`nut.ing.${f.id}`] && en[`nut.fact.${f.id}`], f.id);
    assert.ok(N.FOOD_GROUPS.includes(f.group), f.id);
    assert.ok(f.art || f.emoji || f.id, f.id);
  }
  for (const u of N.PORTION_UNITS) for (const k of ['label', 'one', 'other']) assert.ok(en[`nut.unit.${u}.${k}`], u + k);
  assert.deepEqual(N.factKeys(['carrot', 'carrot', 'nope']), ['nut.fact.carrot']);
  const cov = N.coverage(['pork', 'pasta', 'olive-oil', 'lemon']);
  assert.ok(cov.protein && cov.carb && cov.fat && cov.micro.includes('vitC'));
});
