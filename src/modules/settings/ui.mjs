// Profile & Settings (avatar menu). Preferences, consents (Role 12), export, erase, privacy, about.
import { h, select, field, toast, confirmDialog, downloadText, pageHeader, card } from '../../core/ui.mjs';
import { LANGS } from '../../core/i18n.mjs';
import { CONSENTS, CONSENT_TEXT_VERSION, COLLECTIONS } from '../../core/contracts.mjs';
import { DAILYCARE_LIMITS } from '../../core/dailycare.mjs';
import { exportLegacy, eraseLegacy, hasWalks, deleteWalks } from '../../core/legacy-storage.mjs';

export async function render(main, ctx) {
  const { t, profile } = ctx;

  // --- preferences ---
  const name = h('input', { type: 'text', maxlength: '30', value: profile.displayName, autocomplete: 'nickname' });
  const lang = select(Object.keys(LANGS).map((l) => [l, LANGS[l]['lang.name']]), profile.lang);
  const units = select([['metric', t('settings.metric')], ['imperial', t('settings.imperial')]], profile.unitSystem);
  const theme = select([['light', t('settings.themeLight')], ['dark', t('settings.themeDark')]], profile.theme);
  const glass = h('input', { type: 'number', inputmode: 'numeric', min: String(DAILYCARE_LIMITS.glassMinMl), max: String(DAILYCARE_LIMITS.glassMaxMl), step: '10', value: String(profile.glassMl) });
  const healthCard = h('input', { type: 'checkbox', class: 'switch', checked: profile.showHealthCard, id: 'set-hc' });
  const save = h('button', { class: 'btn primary' }, t('common.save'));
  save.addEventListener('click', async () => {
    const g = Number(glass.value);
    if (!Number.isInteger(g) || g < DAILYCARE_LIMITS.glassMinMl || g > DAILYCARE_LIMITS.glassMaxMl) {
      glass.setAttribute('aria-invalid', 'true'); toast(t('settings.glassInvalid', { min: DAILYCARE_LIMITS.glassMinMl, max: DAILYCARE_LIMITS.glassMaxMl })); return;
    }
    glass.removeAttribute('aria-invalid');
    await ctx.saveProfile({ displayName: name.value.trim(), lang: lang.value, unitSystem: units.value, theme: theme.value, glassMl: g, showHealthCard: healthCard.checked });
    toast(t('common.saved'));
    ctx.rerender();
  });

  // --- consents ---
  const consentRows = Object.entries(CONSENTS).filter(([id]) => id !== 'core.local.storage').map(([id, def]) => {
    const sw = h('input', { type: 'checkbox', class: 'switch', checked: ctx.consent.isGranted(id), disabled: !def.available, 'aria-labelledby': `c-${id}` });
    sw.addEventListener('change', async () => {
      if (sw.checked) { await ctx.consent.set(id, true); toast(t('consent.granted')); return; }
      await ctx.consent.set(id, false);
      // Withdrawal: offer erasure of what was collected under this consent.
      // Route Lab keeps walks in the browser's own storage (legacy page).
      if (id === 'route.tracks.store' && hasWalks()) {
        const yes = await confirmDialog({ title: t('consent.withdrawTitle'), body: t('consent.withdrawBody'), ok: t('consent.withdrawDelete'), cancel: t('consent.withdrawKeep'), danger: true });
        if (yes) { deleteWalks(); await ctx.bus.emit('data.erased', { scope: 'route-lab.walks' }); toast(t('common.deleted')); }
        return;
      }
      const col = Object.entries(COLLECTIONS).find(([, c]) => c.consent === id)?.[0];
      if (col && (await ctx.data.list(col)).length) {
        const yes = await confirmDialog({ title: t('consent.withdrawTitle'), body: t('consent.withdrawBody'), ok: t('consent.withdrawDelete'), cancel: t('consent.withdrawKeep'), danger: true });
        if (yes) { await ctx.data.clearCollection(col); await ctx.bus.emit('data.erased', { scope: col }); toast(t('common.deleted')); }
      } else toast(t('consent.withdrawn'));
    });
    return h('div', { class: 'switch-row' },
      h('div', {}, h('strong', { id: `c-${id}` }, t(`consent.${id}.title`)), h('p', { class: 'note' }, t(`consent.${id}.text`)),
        !def.available ? h('span', { class: 'chip warn' }, t('consent.notAvailable')) : null),
      sw);
  });

  // --- data ---
  const exportBtn = h('button', { class: 'btn' }, t('settings.exportAll'));
  exportBtn.addEventListener('click', async () => {
    const all = await ctx.data.exportAll();
    downloadText(`kyrosia-export-${ctx.today()}.json`, JSON.stringify({ schema: 'kyrosia.export/2', exportedAt: new Date().toISOString(), note: t('settings.exportNote'), data: all, activities: exportLegacy() }, null, 2), 'application/json');
  });
  const eraseBtn = h('button', { class: 'btn danger' }, t('settings.eraseAll'));
  eraseBtn.addEventListener('click', async () => {
    const yes = await confirmDialog({ title: t('settings.eraseTitle'), body: t('settings.eraseBody'), ok: t('settings.eraseConfirm'), cancel: t('common.cancel'), danger: true });
    if (!yes) return;
    await ctx.data.eraseAll();
    eraseLegacy();
    ctx.consent.reset();
    try { const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); } catch { /* ignore */ }
    location.hash = '#/home';
    location.reload();
  });

  main.append(
    pageHeader(t('nav.settings')),
    card(h('h2', {}, t('settings.prefs')),
      field(t('settings.name'), name, { hint: t('settings.nameHint') }),
      field(t('settings.language'), lang),
      field(t('settings.units'), units),
      field(t('settings.theme'), theme),
      field(t('settings.glass'), glass, { hint: t('settings.glassHint') }),
      h('div', { class: 'switch-row' }, h('label', { for: 'set-hc' }, t('settings.showHealthCard')), healthCard),
      h('div', { class: 'row end' }, save)),
    card(h('h2', {}, t('settings.tools')),
      h('ul', { class: 'list' },
        h('li', {}, h('a', { href: 'motion-lab/index.html' }, t('settings.motionLab')), h('p', { class: 'note' }, t('settings.motionLabDesc'))),
        h('li', {}, h('a', { href: '#/credits' }, t('credits.title')), h('p', { class: 'note' }, t('credits.sub'))))),
    card(h('h2', {}, t('settings.consents')), h('p', { class: 'note' }, t('settings.consentsIntro', { v: CONSENT_TEXT_VERSION })), ...consentRows),
    card(h('h2', {}, t('settings.privacy')),
      h('ul', {}, ['privacy.local', 'privacy.noEncryption', 'privacy.noTelemetry', 'privacy.camera', 'privacy.export'].map((k) => h('li', {}, t(k))))),
    card(h('h2', {}, t('settings.data')), h('div', { class: 'row' }, exportBtn, eraseBtn)),
    card(h('h2', {}, t('settings.about')),
      h('p', {}, `Kyrosia ${ctx.version} · ${t('settings.build')}`),
      h('p', { class: 'note' }, t('settings.artNote')),
      h('p', { class: 'note' }, t('settings.thirdParty'))),
  );
}
