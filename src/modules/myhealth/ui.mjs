// My Health (Role 02) screens S1–S7 on top of the existing, tested core (core/, from chat02 v0.1).
// Rules kept from SPEC-chat02: neutral wording, no BMI categories, no goal lines, single chart colour,
// "Not clinically verified" + source + method on every value, BMI note wherever BMI appears.
import { h, svg, card, toast, field, select, pageHeader, confirmDialog, downloadText } from '../../core/ui.mjs';
import { ICONS } from '../../core/art.mjs';
import { ConsentRequiredError } from '../../core/data.mjs';
import {
  createRepo, TYPES, SOURCES, METHODS, COMPOSITION_TYPES, allowedUnits, displayValue, describeProvenance,
  bmiSeries, renderLineChartSVG, chartTable, exportJSON, exportCSV, exportFileName, cmToFtIn,
} from './core/index.mjs';

const CONSENT = 'health.measurements.store';
const tt = (t) => (k, p) => t(`mh.${k}`, p); // namespaced core keys

async function emit(ctx, kind, r) { await ctx.bus.emit(`myhealth.measurement.${kind}`, { id: r.id, type: r.type, date: r.date }); }

function fmt(ctx, r) {
  const d = displayValue(r.type, r.value, ctx.profile.unitSystem, r.unit);
  if (r.type === 'height' && ctx.profile.unitSystem === 'imperial') { const { ft, inch } = cmToFtIn(r.value); return `${ft}′ ${inch}″`; }
  return `${ctx.t.num(d.value)} ${d.unit}`;
}

export async function latestSummary(ctx) {
  if (!ctx.consent.isGranted(CONSENT)) return null;
  const all = await createRepo(ctx.data).list();
  const w = all.filter((r) => r.type === 'weight'), hh = all.filter((r) => r.type === 'height');
  if (!w.length) return null;
  const last = w[w.length - 1];
  const b = bmiSeries(w, hh);
  return { weight: fmt(ctx, last), weightDate: ctx.t.date(last.date), bmi: b.available ? ctx.t.num(b.points[b.points.length - 1].value) : null };
}

export async function homeCard(ctx) {
  const { t } = ctx;
  if (!ctx.profile.showHealthCard) return null;
  const s = await latestSummary(ctx);
  return card(
    h('div', { class: 'row between' }, h('h2', {}, t('nav.myhealth')), h('a', { href: '#/myhealth' }, t('common.open'))),
    s ? h('div', {}, h('p', {}, `${t('mh.type.weight')}: ${s.weight} · ${s.weightDate}`),
      s.bmi ? h('p', {}, `${t('mh.myhealth.bmi')}: ${s.bmi}`) : null,
      s.bmi ? h('p', { class: 'note' }, t('mh.bmi.note')) : null)
      : h('p', { class: 'note' }, t('home.healthEmpty')));
}

export async function render(main, ctx) {
  const { t } = ctx;
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const v = q.get('v') ?? 'overview';
  main.append(pageHeader(t('nav.myhealth'), t('mh.sub')));
  if (!ctx.consent.isGranted(CONSENT)) {
    main.append(card(h('h2', {}, t(`consent.${CONSENT}.title`)), h('p', {}, t(`consent.${CONSENT}.text`)), h('p', { class: 'note' }, t('privacy.noEncryption')),
      h('button', { class: 'btn primary', onclick: async () => { await ctx.consent.set(CONSENT, true); ctx.rerender(); } }, t('mh.allow'))));
    return;
  }
  const repo = createRepo(ctx.data);
  main.append(h('div', { class: 'row', style: { marginBottom: '1rem' } }, ['overview', 'add', 'history', 'charts', 'export'].map((x) =>
    h('a', { class: `btn${x === v ? ' primary' : ''}`, href: `#/myhealth?v=${x}`, 'aria-current': x === v ? 'page' : null }, t(`mh.tab.${x}`)))));
  if (v === 'add') return form(main, ctx, repo, null);
  if (v === 'edit') return form(main, ctx, repo, q.get('id'));
  if (v === 'history') return history(main, ctx, repo, q.get('type') ?? 'all');
  if (v === 'detail') return detail(main, ctx, repo, q.get('id'));
  if (v === 'charts') return charts(main, ctx, repo, q.get('type') ?? 'weight');
  if (v === 'export') return exporter(main, ctx, repo);
  return overview(main, ctx, repo);
}

async function overview(main, ctx, repo) {
  const { t } = ctx;
  const all = await repo.list();
  if (!all.length) { main.append(card(h('p', {}, t('mh.empty.history')), h('a', { class: 'btn primary', href: '#/myhealth?v=add' }, svg(ICONS.plus), t('mh.addEntry')))); return; }
  const latest = (type) => all.filter((r) => r.type === type).at(-1);
  const rows = TYPES.filter((x) => x !== 'other').map((type) => [type, latest(type)]).filter(([, r]) => r);
  const b = bmiSeries(all.filter((r) => r.type === 'weight'), all.filter((r) => r.type === 'height'));
  main.append(card(h('h2', {}, t('mh.latest')),
    h('ul', { class: 'list' }, rows.map(([type, r]) => h('li', {}, h('a', { href: `#/myhealth?v=detail&id=${r.id}` }, h('strong', {}, `${t(`mh.type.${type}`)}: ${fmt(ctx, r)}`)), provenance(ctx, r)))),
    h('h3', {}, t('mh.myhealth.bmi')),
    b.available ? h('div', {}, h('p', { class: 'stat' }, ctx.t.num(b.points.at(-1).value)), b.points.at(-1).heightFromLater ? h('p', { class: 'note' }, t('mh.bmi.heightFromLater')) : null)
      : h('p', { class: 'note' }, t(`mh.bmi.unavailable.${b.reason}`)),
    h('p', { class: 'note' }, t('mh.bmi.note')),
    h('a', { class: 'btn primary', href: '#/myhealth?v=add' }, svg(ICONS.plus), t('mh.addEntry'))));
}

function provenance(ctx, r) {
  const { t } = ctx;
  const p = describeProvenance(r);
  return h('p', { class: 'note' }, [t.date(r.date), t(`mh.${p.sourceKey}`), p.methodKey ? t(`mh.${p.methodKey}`) : null, t(`mh.${p.verificationKey}`)].filter(Boolean).join(' · '));
}

async function form(main, ctx, repo, id) {
  const { t } = ctx;
  const cur = id ? (await repo.list({ includeDeleted: false })).find((r) => r.id === id) : null;
  if (id && !cur) { main.append(card(h('p', {}, t('mh.err.record.notFound')))); return; }
  const sys = ctx.profile.unitSystem;
  const type = select(TYPES.map((x) => [x, t(`mh.type.${x}`)]), cur?.type ?? 'weight', { disabled: !!cur });
  const value = h('input', { type: 'text', inputmode: 'decimal', value: cur ? String(cur.enteredValue) : '' });
  const unit = h('select');
  const unitFree = h('input', { type: 'text', maxlength: '12', value: cur?.type === 'other' ? cur.unit : '' });
  const name = h('input', { type: 'text', maxlength: '40', value: cur?.name ?? '' });
  const date = h('input', { type: 'date', value: cur?.date ?? ctx.today(), max: ctx.today() });
  const source = select([['', t('common.choose')], ...SOURCES.map((s) => [s, t(`mh.source.${s}`)])], cur?.source ?? 'manual');
  const method = select([['', t('common.choose')], ...METHODS.map((m) => [m, t(`mh.method.${m}`)])], cur?.method ?? '');
  const note = h('textarea', { maxlength: '500' }, cur?.note ?? '');
  const F = {
    type: field(t('mh.form.type'), type), value: field(t('mh.form.value'), value), unit: field(t('mh.form.unit'), unit), unitFree: field(t('mh.form.unit'), unitFree),
    name: field(t('mh.form.name'), name), date: field(t('common.date'), date), source: field(t('mh.form.source'), source), method: field(t('mh.form.method'), method), note: field(t('common.note'), note),
  };
  const sync = () => {
    const ty = type.value, au = allowedUnits(ty);
    F.unit.hidden = !au; F.unitFree.hidden = !!au; F.name.hidden = ty !== 'other';
    if (au) {
      const pref = cur?.enteredUnit && au.includes(cur.enteredUnit) ? cur.enteredUnit : (sys === 'imperial' ? au[au.length - 1] : au[0]);
      unit.replaceChildren(...au.map((u) => h('option', { value: u, selected: u === pref }, u)));
    }
    F.method.querySelector('label').textContent = `${t('mh.form.method')}${COMPOSITION_TYPES.includes(ty) ? ' *' : ` (${t('common.optional')})`}`;
  };
  type.addEventListener('change', sync); sync();

  const clearErrors = () => { for (const f of Object.values(F)) { f.querySelector('.field-error').textContent = ''; f.querySelector('input,select,textarea')?.removeAttribute('aria-invalid'); } };
  const showErrors = (errors) => {
    for (const e of errors) {
      const key = e.field === 'unit' && type.value === 'other' ? 'unitFree' : e.field;
      const f = F[key] ?? F.value;
      f.querySelector('.field-error').textContent = t(`mh.err.${e.code}`, e.params);
      f.querySelector('input,select,textarea')?.setAttribute('aria-invalid', 'true');
    }
    main.querySelector('[aria-invalid="true"]')?.focus();
  };
  const save = h('button', { class: 'btn primary' }, t('common.save'));
  const submit = async (confirmWarnings = false) => {
    clearErrors();
    const input = { type: type.value, value: value.value, unit: allowedUnits(type.value) ? unit.value : unitFree.value, name: name.value, date: date.value, source: source.value || undefined, method: method.value || undefined, note: note.value };
    let r;
    try { r = cur ? await repo.update(cur.id, input, { confirmWarnings }) : await repo.add(input, { confirmWarnings }); }
    catch (e) { if (e instanceof ConsentRequiredError) { toast(t('mh.needConsent')); ctx.rerender(); return; } toast(t('app.saveError')); return; }
    if (r.needsConfirmation) {
      const ok = await confirmDialog({ title: t('mh.checkTitle'), body: r.warnings.map((w) => t(`mh.${w.code}`, w.params)).join(' '), ok: t('mh.saveAnyway'), cancel: t('common.back') });
      if (ok) await submit(true);
      return;
    }
    if (!r.ok) { showErrors(r.errors); return; }
    await emit(ctx, cur ? 'updated' : 'added', r.record);
    toast(t('common.saved'));
    location.hash = `#/myhealth?v=detail&id=${r.record.id}`;
  };
  save.addEventListener('click', () => submit(false));
  main.append(card(h('h2', {}, cur ? t('mh.editEntry') : t('mh.addEntry')), ...Object.values(F), h('p', { class: 'note' }, t('mh.verification.notClinicallyVerified')), h('div', { class: 'row end' }, save)));
}

async function history(main, ctx, repo, type) {
  const { t } = ctx;
  const filter = select([['all', t('common.all')], ...TYPES.map((x) => [x, t(`mh.type.${x}`)])], type, { 'aria-label': t('mh.filter') });
  filter.addEventListener('change', () => { location.hash = `#/myhealth?v=history&type=${filter.value}`; });
  const list = (await repo.list(type === 'all' ? {} : { type })).reverse();
  main.append(card(h('div', { class: 'row between' }, h('h2', {}, t('mh.tab.history')), h('div', { style: { minWidth: '10rem' } }, filter)),
    list.length ? h('ul', { class: 'list' }, list.map((r) => h('li', {}, h('a', { href: `#/myhealth?v=detail&id=${r.id}` }, h('strong', {}, `${r.type === 'other' ? r.name : t(`mh.type.${r.type}`)}: ${fmt(ctx, r)}`)), provenance(ctx, r))))
      : h('p', { class: 'note' }, t('mh.empty.history'))));
}

async function detail(main, ctx, repo, id) {
  const { t } = ctx;
  const r = (await repo.list({ includeDeleted: true })).find((x) => x.id === id);
  if (!r) { main.append(card(h('p', {}, t('mh.err.record.notFound')))); return; }
  const del = h('button', { class: 'btn danger' }, t('common.delete'));
  del.addEventListener('click', async () => {
    await repo.remove(r.id); await emit(ctx, 'deleted', r);
    const undo = await confirmDialog({ title: t('mh.deleted'), body: t('mh.undoBody'), ok: t('mh.undo'), cancel: t('common.done') });
    if (undo) { await repo.restore(r.id); await emit(ctx, 'updated', r); toast(t('mh.restored')); }
    location.hash = '#/myhealth?v=history';
  });
  const restore = h('button', { class: 'btn primary' }, t('mh.restore'));
  restore.addEventListener('click', async () => { await repo.restore(r.id); await emit(ctx, 'updated', r); ctx.rerender(); });
  main.append(card(
    h('h2', {}, `${r.type === 'other' ? r.name : t(`mh.type.${r.type}`)}: ${fmt(ctx, r)}`),
    provenance(ctx, r),
    r.deletedAt ? h('p', { class: 'chip warn' }, t('mh.isDeleted')) : null,
    r.note ? h('p', {}, r.note) : null,
    h('p', { class: 'note' }, t('mh.entered', { v: r.enteredValue, u: r.enteredUnit })),
    r.history.length ? h('div', {}, h('h3', {}, t('mh.revisions')), h('ul', { class: 'list' }, [...r.history].reverse().map((s) => h('li', { class: 'note' }, `${t('mh.rev', { n: s.rev })}: ${s.enteredValue} ${s.enteredUnit} · ${t.date(s.date)} · ${t(`mh.source.${s.source}`)}`)))) : null,
    h('div', { class: 'row end' }, r.deletedAt ? restore : h('a', { class: 'btn', href: `#/myhealth?v=edit&id=${r.id}` }, t('common.edit')), r.deletedAt ? null : del)));
}

async function charts(main, ctx, repo, type) {
  const { t } = ctx;
  const CT = ['weight', 'bmi', 'body_fat_pct', 'fat_mass', 'muscle_mass', 'height'];
  const pick = select(CT.map((x) => [x, x === 'bmi' ? t('mh.myhealth.bmi') : t(`mh.type.${x}`)]), type, { 'aria-label': t('mh.chartOf') });
  pick.addEventListener('change', () => { location.hash = `#/myhealth?v=charts&type=${pick.value}`; });
  const all = await repo.list();
  let points, unit, decimals = 1, extra = null;
  if (type === 'bmi') {
    const b = bmiSeries(all.filter((r) => r.type === 'weight'), all.filter((r) => r.type === 'height'));
    points = b.points.map((p) => ({ date: p.date, value: p.value })); unit = '';
    extra = b.available ? h('p', { class: 'note' }, t('mh.bmi.note')) : h('p', { class: 'note' }, t(`mh.bmi.unavailable.${b.reason}`));
  } else {
    const recs = all.filter((r) => r.type === type);
    points = recs.map((r) => { const d = displayValue(r.type, r.value, ctx.profile.unitSystem, r.unit); unit = d.unit; return { date: r.date, value: d.value, id: r.id }; });
  }
  const title = type === 'bmi' ? t('mh.myhealth.bmi') : t(`mh.type.${type}`);
  const chartSvg = points.length ? renderLineChartSVG({ points, title, desc: t('mh.chartDesc', { n: points.length }), unit, decimals, width: 360, height: 240 }) : '';
  const tbl = chartTable(points, { unit, decimals });
  main.append(card(h('div', { class: 'row between' }, h('h2', {}, title), h('div', { style: { minWidth: '10rem' } }, pick)),
    chartSvg ? h('div', { html: chartSvg }) : h('p', { class: 'note' }, t('mh.empty.history')),
    extra,
    tbl.length ? h('details', {}, h('summary', {}, t('mh.showTable')), h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t('common.date')), h('th', {}, title))),
      h('tbody', {}, tbl.map((r) => h('tr', {}, h('td', {}, t.date(r.date)), h('td', {}, `${t.num(r.value)} ${r.unit}`)))))) : null));
}

async function exporter(main, ctx, repo) {
  const { t } = ctx;
  const recs = await repo.list({ includeDeleted: false });
  const sys = ctx.profile.unitSystem;
  const j = h('button', { class: 'btn', disabled: !recs.length }, 'JSON');
  const c = h('button', { class: 'btn', disabled: !recs.length }, 'CSV');
  j.addEventListener('click', () => downloadText(exportFileName('json'), exportJSON(recs, { unitSystem: sys }), 'application/json'));
  c.addEventListener('click', () => downloadText(exportFileName('csv'), exportCSV(recs, { unitSystem: sys }), 'text/csv'));
  main.append(card(h('h2', {}, t('mh.tab.export')), h('p', {}, t('mh.exportIntro')), h('p', { class: 'note' }, t('mh.export.note')),
    recs.length ? null : h('p', { class: 'note' }, t('mh.exportEmpty')), h('div', { class: 'row' }, j, c)));
}
