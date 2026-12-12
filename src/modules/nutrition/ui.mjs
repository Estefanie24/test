// Nutrition Quest UI (Role 03): meal journal, motion brewing, potion collection.
// Motion sensors are used only after consent 'motion.sensors' AND the browser permission;
// otherwise stirring works with taps. Sensor values are used live and never stored.
import { h, svg, card, toast, field, select, pageHeader } from '../../core/ui.mjs';
import { flaskSVG } from '../../core/art.mjs';
import { INGREDIENTS, POTIONS, MEAL_SLOTS, BREW_SIZE, validateMeal, brewResult, createStirrer } from './nutrition.mjs';

const MEALS = 'kyrosia.nutrition.meals';
const BREWS = 'kyrosia.nutrition.brews';
const potionArt = (p, cls = '') => (p.art ? h('img', { src: p.art, alt: '', class: cls, loading: 'lazy' }) : svg(flaskSVG(p.hue), cls));

export async function render(main, ctx) {
  const { t } = ctx;
  const view = (location.hash.split('?')[1] ?? '').replace('v=', '') || 'journal';
  main.append(pageHeader(t('nav.nutrition'), t('nut.sub')));
  main.append(h('div', { class: 'row', role: 'tablist', style: { marginBottom: '1rem' } },
    ['journal', 'brew', 'collection'].map((v) => h('a', { class: `btn${v === view ? ' primary' : ''}`, role: 'tab', 'aria-selected': String(v === view), href: `#/nutrition?v=${v}` }, t(`nut.tab.${v}`)))));
  main.append(h('p', { class: 'note' }, h('a', { href: 'nutrition-quest/index.html' }, t('nut.explorer')), ' · ', t('nut.explorerDesc')));
  if (view === 'brew') return renderBrew(main, ctx);
  if (view === 'collection') return renderCollection(main, ctx);
  return renderJournal(main, ctx);
}

async function renderJournal(main, ctx) {
  const { t } = ctx;
  const chosen = new Set();
  const date = h('input', { type: 'date', value: ctx.today(), max: ctx.today() });
  const slot = select(MEAL_SLOTS.map((s) => [s, t(`nut.slot.${s}`)]), MEAL_SLOTS[Math.min(3, Math.floor(new Date().getHours() / 6))]);
  const custom = h('input', { type: 'text', maxlength: '200', placeholder: t('nut.customPh') });
  const note = h('textarea', { maxlength: '300' });
  const errBox = h('p', { class: 'field-error', role: 'alert' });
  const shelf = h('div', { class: 'grid3' }, INGREDIENTS.map((ing) => {
    const b = h('button', { class: 'tile', 'aria-pressed': 'false' }, h('img', { src: ing.art, alt: '' }), t(`nut.ing.${ing.id}`));
    b.addEventListener('click', () => { chosen.has(ing.id) ? chosen.delete(ing.id) : chosen.add(ing.id); b.setAttribute('aria-pressed', String(chosen.has(ing.id))); });
    return b;
  }));
  const save = h('button', { class: 'btn primary' }, t('nut.logMeal'));
  save.addEventListener('click', async () => {
    const v = validateMeal({ date: date.value, slot: slot.value, ingredientIds: [...chosen], custom: custom.value.split(',').map((s) => s.trim()).filter(Boolean), note: note.value }, { today: ctx.today() });
    if (!v.ok) { errBox.textContent = v.errors.map((e) => t(`nut.err.${e.code}`)).join(' '); return; }
    errBox.textContent = '';
    const id = crypto.randomUUID();
    await ctx.data.put(MEALS, id, { id, ...v.record, createdAt: new Date().toISOString() });
    await ctx.bus.emit('nutrition.meal.logged', { id, date: v.record.date });
    toast(t('nut.logged'));
    ctx.rerender();
  });
  main.append(card(h('h2', {}, t('nut.logTitle')),
    h('div', { class: 'row' }, h('div', { style: { flex: 1 } }, field(t('common.date'), date)), h('div', { style: { flex: 1 } }, field(t('nut.slot'), slot))),
    h('p', { style: { fontWeight: 600 } }, t('nut.pick')), shelf,
    h('div', { style: { marginTop: '.8rem' } }, field(t('nut.custom'), custom, { hint: t('nut.customHint') })),
    field(t('common.note'), note), errBox, h('div', { class: 'row end' }, save),
    h('p', { class: 'note' }, t('nut.noJudgement'))));

  const meals = (await ctx.data.list(MEALS)).sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1)).slice(0, 20);
  main.append(card(h('h2', {}, t('nut.recent')), meals.length ? h('ul', { class: 'list' }, meals.map((m) => {
    const del = h('button', { class: 'btn ghost', 'aria-label': t('common.delete') }, t('common.delete'));
    del.addEventListener('click', async () => { await ctx.data.delete(MEALS, m.id); toast(t('common.deleted')); ctx.rerender(); });
    return h('li', { class: 'row between' }, h('div', {}, h('strong', {}, `${t.date(m.date)} · ${t(`nut.slot.${m.slot}`)}`),
      h('p', { class: 'note' }, [...m.ingredientIds.map((i) => t(`nut.ing.${i}`)), ...m.custom].join(', ')), m.note ? h('p', { class: 'note' }, m.note) : null), del);
  })) : h('p', { class: 'note' }, t('nut.noMeals'))));
}

async function renderBrew(main, ctx) {
  const { t } = ctx;
  const chosen = [];
  const counter = h('p', { class: 'note', 'aria-live': 'polite' });
  const start = h('button', { class: 'btn gold', disabled: true }, t('nut.startBrew'));
  const upd = () => { counter.textContent = t('nut.chosen', { n: chosen.length, max: BREW_SIZE }); start.disabled = chosen.length !== BREW_SIZE; };
  const shelf = h('div', { class: 'grid3' }, INGREDIENTS.map((ing) => {
    const b = h('button', { class: 'tile', 'aria-pressed': 'false' }, h('img', { src: ing.art, alt: '' }), t(`nut.ing.${ing.id}`));
    b.addEventListener('click', () => {
      const i = chosen.indexOf(ing.id);
      if (i >= 0) chosen.splice(i, 1); else if (chosen.length < BREW_SIZE) chosen.push(ing.id); else { toast(t('nut.maxChosen', { max: BREW_SIZE })); return; }
      b.setAttribute('aria-pressed', String(chosen.includes(ing.id))); upd();
    });
    return b;
  }));
  upd();
  const box = card(h('h2', {}, t('nut.brewTitle')), h('p', {}, t('nut.brewIntro')), shelf, counter, h('div', { class: 'row end' }, start));
  main.append(box, h('p', { class: 'note' }, t('nut.collectibleNote')));
  let stopMotion = null;
  start.addEventListener('click', async () => { stopMotion = await stirStage(box, ctx, [...chosen]); });
  return () => stopMotion?.();
}

async function stirStage(box, ctx, ingredients) {
  const { t } = ctx;
  const stir = createStirrer();
  const pct = h('span', { class: 'pct' }, '0%');
  const vortex = h('div', { class: 'vortex' });
  const cauldron = h('div', { class: 'cauldron', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0', 'aria-label': t('nut.stirProgress') }, vortex, pct);
  const tap = h('button', { class: 'btn primary' }, t('nut.stirTap'));
  const motionBtn = h('button', { class: 'btn' }, t('nut.useMotion'));
  const status = h('p', { class: 'note', 'aria-live': 'polite' }, t('nut.stirHint'));
  let finished = false, listener = null;
  const stop = () => { if (listener) removeEventListener('devicemotion', listener); listener = null; };
  const update = async (p) => {
    const v = Math.round(p * 100);
    pct.textContent = `${v}%`; cauldron.style.setProperty('--p', String(p)); cauldron.setAttribute('aria-valuenow', String(v));
    if (stir.done() && !finished) { finished = true; stop(); await reveal(box, ctx, ingredients); }
  };
  tap.addEventListener('click', () => update(stir.tap()));
  motionBtn.addEventListener('click', async () => {
    if (!ctx.consent.isGranted('motion.sensors')) { status.textContent = t('nut.motionNeedsConsent'); return; }
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        if ((await DeviceMotionEvent.requestPermission()) !== 'granted') { status.textContent = t('nut.motionDenied'); return; }
      }
      if (typeof DeviceMotionEvent === 'undefined') { status.textContent = t('nut.motionUnavailable'); return; }
      listener = (e) => { const a = e.acceleration ?? e.accelerationIncludingGravity; if (!a) return; let m = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0); if (!e.acceleration) m = Math.abs(m - 9.81); update(stir.motion(m)); };
      addEventListener('devicemotion', listener);
      status.textContent = t('nut.motionOn');
    } catch { status.textContent = t('nut.motionUnavailable'); }
  });
  box.replaceChildren(h('h2', {}, t('nut.stirTitle')), cauldron, status, h('div', { class: 'row', style: { justifyContent: 'center' } }, tap, motionBtn));
  return stop;
}

async function reveal(box, ctx, ingredients) {
  const { t } = ctx;
  const brews = await ctx.data.list(BREWS);
  const { potion, isNew } = brewResult(ingredients, [...new Set(brews.map((b) => b.potionId))]);
  const id = crypto.randomUUID();
  const date = ctx.today();
  await ctx.data.put(BREWS, id, { id, potionId: potion.id, ingredients, date, createdAt: new Date().toISOString() });
  await ctx.bus.emit('nutrition.brew.completed', { id, potionId: potion.id, date });
  box.replaceChildren(h('div', { class: 'potion-card sparkle' },
    h('h2', {}, isNew ? t('nut.newPotion') : t('nut.againPotion')), potionArt(potion),
    h('h3', {}, t(`nut.potion.${potion.id}`)), h('p', { class: 'note' }, t('nut.collectibleNote')),
    h('div', { class: 'row', style: { justifyContent: 'center' } },
      h('a', { class: 'btn', href: '#/nutrition?v=collection' }, t('nut.tab.collection')), h('button', { class: 'btn primary', onclick: () => ctx.rerender() }, t('nut.brewAgain')))));
}

async function renderCollection(main, ctx) {
  const { t } = ctx;
  const have = new Set((await ctx.data.list(BREWS)).map((b) => b.potionId));
  main.append(card(h('h2', {}, t('nut.collectionTitle', { n: have.size, total: POTIONS.length })),
    h('div', { class: 'grid3' }, POTIONS.map((p) => h('div', { class: `tile${have.has(p.id) ? '' : ' locked'}` },
      have.has(p.id) ? potionArt(p) : svg(flaskSVG('#B9BFD0')),
      h('span', {}, have.has(p.id) ? t(`nut.potion.${p.id}`) : t('nut.undiscovered'))))),
    h('p', { class: 'note' }, t('nut.collectibleNote'))));
}
