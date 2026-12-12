// Vitality Garden (Role 04). Listens to self-care events and grows plants (see garden.mjs rules).
import { h, svg, card, toast, pageHeader } from '../../core/ui.mjs';
import { ICONS, plantSVG } from '../../core/art.mjs';
import { ACHIEVEMENTS } from '../../core/achievements.mjs';
import { CARE_ACTIONS } from '../../core/contracts.mjs';
import { initialGarden, plantSeed, receiveCare, growingPlant, SPECIES, STAGES } from './garden.mjs';

const COL = 'kyrosia.garden.state';
const KIND_ICON = { water: 'drop', sleep: 'moon', steps: 'path', meal: 'leaf', brew: 'flask', care_session: 'wave', relax: 'bloom', mind: 'crystal', move: 'star' };
const load = async (ctx) => (await ctx.data.get(COL, 'garden')) ?? initialGarden();

export function init(ctx) {
  // serialise updates so two events in the same tick cannot overwrite each other
  let chain = Promise.resolve();
  const feed = (kind) => (p) => { chain = chain.then(async () => {
    const g = await load(ctx);
    const r = receiveCare(g, kind, p.date);
    if (!r.counted) return;
    await ctx.data.put(COL, 'garden', r.garden);
    for (const gr of r.grew) await ctx.bus.emit('garden.plant.grew', gr);
    const lum = r.grew.filter((gr) => gr.stage === STAGES.length - 1).length;
    await ctx.achievements.recordGarden({ blooms: r.bloomed, luminous: lum, drops: 1 });
    if (r.grew.length) toast(ctx.t('garden.grewToast', { stage: ctx.t(`garden.stage.${r.grew[0].stage}`) }));
  }).catch(() => {}); return chain; };
  ctx.bus.on('dailycare.updated', (p) => feed(p.field)(p));
  ctx.bus.on('nutrition.meal.logged', feed('meal'));
  ctx.bus.on('nutrition.brew.completed', feed('brew'));
  ctx.bus.on('care.session.completed', feed('care_session'));
  ctx.bus.on('activity.completed', (p) => feed(p.kind)(p));
}

export async function homeCard(ctx) {
  const { t } = ctx;
  const g = await load(ctx);
  const p = growingPlant(g) ?? g.plants[g.plants.length - 1];
  const n = g.today.date === ctx.today() ? g.today.kinds.length : 0;
  return card(
    h('div', { class: 'row between' }, h('h2', {}, t('nav.garden')), h('a', { href: '#/garden' }, t('common.open'))),
    h('div', { class: 'row' }, svg(plantSVG(p?.species ?? 'tealfern', p?.stage ?? 0), 'plant-mini'),
      h('p', { style: { flex: '1' } }, p ? t('home.gardenLine', { stage: t(`garden.stage.${p.stage}`), n }) : t('home.gardenEmpty'))));
}

export async function render(main, ctx) {
  const { t } = ctx;
  const g = await load(ctx);
  const today = g.today.date === ctx.today() ? g.today.kinds : [];

  main.append(pageHeader(t('nav.garden'), t('garden.sub')));
  main.append(h('div', { class: 'banner info' }, t('garden.rules')));

  // plant a seed
  const seedRow = h('div', { class: 'grid3' }, SPECIES.map((sp) => {
    const b = h('button', { class: 'tile' }, svg(plantSVG(sp, 3, { size: 64 })), t(`garden.species.${sp}`));
    b.addEventListener('click', async () => {
      const cur = await load(ctx);
      const r = plantSeed(cur, sp);
      if (!r.ok) { toast(t(`garden.err.${r.code}`)); return; }
      await ctx.data.put(COL, 'garden', r.garden);
      await ctx.bus.emit('garden.seed.planted', { plantId: r.plantId, species: sp });
      await ctx.achievements.recordGarden({ planted: 1 });
      toast(t('garden.planted'));
      ctx.rerender();
    });
    return b;
  }));
  const growing = growingPlant(g);

  main.append(card(
    h('h2', {}, t('garden.bed')),
    g.plants.length
      ? h('div', { class: 'garden-bed' }, g.plants.map((p) => h('div', { class: `plant${p === growing ? ' growing' : ''}` },
        svg(plantSVG(p.species, p.stage)), h('span', {}, `${t(`garden.species.${p.species}`)} · ${t(`garden.stage.${p.stage}`)}`))))
      : h('p', { class: 'note' }, t('garden.empty')),
    !growing ? h('div', {}, h('h3', {}, t('garden.plantTitle')), seedRow) : null));

  main.append(card(h('h2', {}, t('garden.todayTitle')),
    h('p', { class: 'note' }, t('garden.todayHint')),
    h('ul', { class: 'drops', 'aria-label': t('garden.todayTitle') }, CARE_ACTIONS.map((k) => h('li', { class: `drop-dot${today.includes(k) ? ' on' : ''}`, title: t(`garden.kind.${k}`), 'aria-label': `${t(`garden.kind.${k}`)}: ${today.includes(k) ? t('common.yes') : t('common.notYet')}` }, svg(ICONS[KIND_ICON[k]])))),
    h('p', { class: 'note' }, t('garden.total', { n: g.totalDrops })),
    growing ? h('p', {}, t('garden.next', { stage: t(`garden.stage.${Math.min(growing.stage + 1, STAGES.length - 1)}`) })) : null));

  // v0.3 migration: drops collected before drop counting existed
  const cnt = await ctx.achievements.counters();
  if ((cnt.garden.drops ?? 0) < g.totalDrops) await ctx.achievements.recordGarden({ drops: g.totalDrops - (cnt.garden.drops ?? 0) });
  const un = new Map((await ctx.achievements.unlocked()).map((a) => [a.id, a]));
  main.append(card(h('div', { class: 'row between' }, h('h2', {}, t('home.achievements')), h('span', { class: 'note' }, t('garden.achCount', { n: un.size, total: ACHIEVEMENTS.length }))),
    h('div', { class: 'grid3 ach-grid' }, [...ACHIEVEMENTS].sort((a, b) => Number(un.has(b.id)) - Number(un.has(a.id))).map((a) => h('div', { class: 'ach' },
      h('div', { class: `badge${un.has(a.id) ? '' : ' off'}` }, svg(ICONS[a.icon])),
      h('strong', {}, t(`ach.${a.id}.name`)), h('span', {}, un.has(a.id) ? t.date(un.get(a.id).unlockedAt.slice(0, 10)) : t(`ach.${a.id}.how`)))))));
}
