// First-run onboarding (Roles 01 + 12). Nothing is stored before the user accepts.
// Requires: adult confirmation (18+, MVP policy) and acceptance of local storage. No account, no cloud.
import { h, select, toast } from '../../core/ui.mjs';
import { LANGS } from '../../core/i18n.mjs';

export async function render(main, ctx, done) {
  const { t } = ctx;
  const lang = select(Object.keys(LANGS).map((l) => [l, LANGS[l]['lang.name']]), t.lang(), { id: 'ob-lang' });
  lang.addEventListener('change', () => { t.set(lang.value); main.replaceChildren(); render(main, ctx, done); });
  const age = h('input', { type: 'checkbox', id: 'ob-age' });
  const store = h('input', { type: 'checkbox', id: 'ob-store' });
  const btn = h('button', { class: 'btn primary', disabled: true }, t('ob.start'));
  const sync = () => { btn.disabled = !(age.checked && store.checked); };
  age.addEventListener('change', sync); store.addEventListener('change', sync);
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      await ctx.consent.set('core.local.storage', true);
      await ctx.saveProfile({ lang: lang.value, ageConfirmed: true, onboardedAt: new Date().toISOString() });
      await done();
    } catch { toast(t('app.saveError')); btn.disabled = false; }
  });
  main.append(
    h('section', { class: 'card hero' }, h('h1', {}, t('ob.title')), h('p', { class: 'sub' }, t('app.tagline'))),
    h('section', { class: 'card' },
      h('div', { class: 'field' }, h('label', { for: 'ob-lang' }, t('settings.language')), lang),
      h('h2', {}, t('ob.whatTitle')),
      h('ul', {}, ['ob.what1', 'ob.what2', 'ob.what3', 'ob.what4'].map((k) => h('li', {}, t(k)))),
      h('div', { class: 'banner info' }, t('ob.notMedical')),
      h('label', { class: 'check', for: 'ob-age' }, age, t('ob.age')),
      h('label', { class: 'check', for: 'ob-store' }, store, t('consent.core.local.storage.text')),
      h('p', { class: 'note' }, t('privacy.noEncryption')),
      h('div', { class: 'row end' }, btn)),
  );
}
