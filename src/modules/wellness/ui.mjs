// Wellness tab. MVP content: the shared DailyCare log (water, sleep, steps; self-reported) and the
// Phase 2 module doors (Motion Lab, Rhythm of Motion, Route Lab, Crystal Focus, Relaxation Sanctuary),
// shown as "coming in Phase 2". No targets are judged; there is no "you missed" message anywhere.
import { h, svg, card, toast, pageHeader, confirmDialog } from '../../core/ui.mjs';
import { ICONS } from '../../core/art.mjs';

// Wellness activities. "href" = live module (from Argyria, integrated in v0.2); no href = planned.
const ACTIVITIES = [
  { id: 'relaxation', icon: 'moon', href: 'relaxation-sanctuary/index.html' },
  { id: 'crystal-focus', icon: 'crystal', href: 'crystal-focus/index.html' },
  { id: 'rhythm', icon: 'star', href: 'rhythm-motion/index.html' },
  { id: 'route-lab', icon: 'path', href: 'route-lab/index.html' },
  { id: 'echo-dance', icon: 'wave', href: null },
  { id: 'bp-coach', icon: 'heartPulse', href: null },
];

const BACKFILL_DAYS = 60; // earlier days can be logged up to 60 days back (v0.3)
const daysAgo = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() - n); return localDay(d); };
const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

async function dailyCareCard(ctx, { compact = false, date: chosen = null } = {}) {
  const { t } = ctx;
  const today = ctx.today();
  const date = compact || !chosen ? today : chosen;
  const day = await ctx.dailycare.get(date);
  const glass = ctx.profile.glassMl;
  const box = card();
  const redraw = async (d = date) => { box.replaceWith(await dailyCareCard(ctx, { compact, date: d })); if (!compact) document.dispatchEvent(new CustomEvent('kyrosia:dc-changed')); };
  const picker = compact ? null : h('input', { type: 'date', value: date, max: today, min: daysAgo(today, BACKFILL_DAYS), 'aria-label': t('dc.dayPicker') });
  picker?.addEventListener('change', () => { const v = picker.value; if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v <= today && v >= daysAgo(today, BACKFILL_DAYS)) redraw(v); });
  const fail = (r) => { if (!r.ok) toast(t(`dc.err.${r.code}`)); return r.ok; };

  const addWater = h('button', { class: 'btn primary', 'aria-label': t('dc.addGlassAria', { ml: glass }) }, svg(ICONS.plus), t('dc.glass', { ml: glass }));
  addWater.addEventListener('click', async () => { if (fail(await ctx.dailycare.addWater(date, glass))) { toast(t('dc.waterAdded')); redraw(); } });
  const undo = h('button', { class: 'btn ghost icon', 'aria-label': t('dc.removeGlass'), disabled: !day.waterMl }, svg(ICONS.minus));
  undo.addEventListener('click', async () => { if (fail(await ctx.dailycare.addWater(date, -glass))) redraw(); });

  const sleep = h('input', { type: 'number', inputmode: 'decimal', min: '0', max: '24', step: '0.25', value: day.sleepHours ?? '', id: `dc-sleep${compact ? '-c' : ''}`, placeholder: '7.5' });
  const steps = h('input', { type: 'number', inputmode: 'numeric', min: '0', max: '100000', step: '1', value: day.steps ?? '', id: `dc-steps${compact ? '-c' : ''}`, placeholder: '0' });
  const saveSleep = h('button', { class: 'btn' }, t('common.save'));
  saveSleep.addEventListener('click', async () => {
    const v = sleep.value === '' ? null : Number(sleep.value.replace(',', '.'));
    if (fail(await ctx.dailycare.setSleep(date, v))) { toast(t('common.saved')); redraw(); }
  });
  const saveSteps = h('button', { class: 'btn' }, t('common.save'));
  saveSteps.addEventListener('click', async () => {
    const v = steps.value === '' ? null : Number(steps.value);
    if (fail(await ctx.dailycare.setSteps(date, v))) { toast(t('common.saved')); redraw(); }
  });

  box.append(...[ // native append would print null as text: drop empty items
    h('div', { class: 'row between' }, h('h2', {}, date === today ? t('dc.title') : t('dc.titleDay', { date: t.date(date) })), compact ? h('a', { href: '#/wellness' }, t('common.open')) : picker),
    !compact ? h('p', { class: 'note' }, date === today ? t('dc.pickHint') : t('dc.pastHint')) : null,
    h('div', { class: 'row between' },
      h('div', {}, svg(ICONS.drop), ' ', h('span', { class: 'stat' }, t.num(day.waterMl), h('small', {}, ' ml'))),
      h('div', { class: 'row' }, undo, addWater)),
    h('div', { class: 'row', style: { marginTop: '.6rem' } },
      h('label', { for: sleep.id, style: { minWidth: '7.5rem' } }, svg(ICONS.moon), ' ', t('dc.sleep')), h('div', { style: { flex: '1', minWidth: '6rem' } }, sleep), saveSleep),
    h('div', { class: 'row', style: { marginTop: '.6rem' } },
      h('label', { for: steps.id, style: { minWidth: '7.5rem' } }, svg(ICONS.path), ' ', t('dc.steps')), h('div', { style: { flex: '1', minWidth: '6rem' } }, steps), saveSteps),
    day.stepsSource === 'route-lab' ? h('p', { class: 'note' }, t('dc.stepsFromRoute')) : null,
    h('p', { class: 'note' }, t('dc.selfReported'))].filter(Boolean));
  return box;
}

export const homeCard = (ctx) => dailyCareCard(ctx, { compact: true });

// Route Lab sends "#/wellness?addSteps=N&src=route-lab". The user confirms before anything is saved.
async function offerRouteSteps(main, ctx) {
  const { t } = ctx;
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const n = Number(q.get('addSteps'));
  if (!q.has('addSteps')) return;
  history.replaceState(null, '', '#/wellness');
  if (!Number.isInteger(n) || n <= 0 || n > 100000 || q.get('src') !== 'route-lab') return;
  const date = ctx.today();
  const day = await ctx.dailycare.get(date);
  const ok = await confirmDialog({
    title: t('dc.routeStepsTitle'),
    body: day.steps ? t('dc.routeStepsReplace', { n: t.num(n), old: t.num(day.steps) }) : t('dc.routeStepsBody', { n: t.num(n) }),
    ok: t('dc.routeStepsOk'), cancel: t('common.cancel'),
  });
  if (!ok) return;
  const r = await ctx.dailycare.setSteps(date, n, { source: 'route-lab' });
  toast(r.ok ? t('common.saved') : t(`dc.err.${r.code}`));
}

export async function render(main, ctx) {
  const { t } = ctx;
  await offerRouteSteps(main, ctx);
  main.append(pageHeader(t('nav.wellness'), t('wellness.sub')), await dailyCareCard(ctx));
  const recent = card();
  const drawRecent = async () => {
  const days = (await ctx.dailycare.list()).slice(-7).reverse();
  recent.replaceChildren(h('h2', {}, t('dc.recent')),
    days.length ? h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t('common.date')), h('th', {}, t('dc.water')), h('th', {}, t('dc.sleep')), h('th', {}, t('dc.steps')))),
      h('tbody', {}, days.map((d) => h('tr', {}, h('td', {}, t.date(d.date)), h('td', {}, `${t.num(d.waterMl)} ml`), h('td', {}, d.sleepHours ?? '–'), h('td', {}, d.steps === null ? '–' : t.num(d.steps))))))
      : h('p', { class: 'note' }, t('dc.none')));
  };
  await drawRecent();
  main.append(recent);
  const onChange = () => drawRecent();
  document.addEventListener('kyrosia:dc-changed', onChange);
  main.append(card(h('h2', {}, t('wellness.more')), h('div', { class: 'grid2' }, ACTIVITIES.map((m) => (m.href
    ? h('a', { class: 'tile', href: m.href, style: { textDecoration: 'none' } }, svg(ICONS[m.icon]), h('strong', {}, t(`wellness.${m.id}`)), h('span', { class: 'note' }, t(`wellness.${m.id}.desc`)))
    : h('div', { class: 'tile locked', 'aria-disabled': 'true' }, svg(ICONS[m.icon]), h('strong', {}, t(`wellness.${m.id}`)), h('span', { class: 'chip' }, t('common.comingSoon'))))))));
  return () => document.removeEventListener('kyrosia:dc-changed', onChange);
}
