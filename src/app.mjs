// Kyrosia app shell (Role 01). Boots shared services (Roles 11/12), mounts modules, routes.
// Navigation (confirmed direction): five tabs Home, Wellness, Nutrition, Garden, Care + avatar menu
// with My Health and Profile & Settings.
import { createIdbStore, createMemoryStore, createDataService } from './core/data.mjs';
import { createEventBus } from './core/events.mjs';
import { createConsentService } from './core/consent.mjs';
import { createDailyCare, localDate } from './core/dailycare.mjs';
import { createAchievements } from './core/achievements.mjs';
import { createI18n } from './core/i18n.mjs';
import { h, svg, toast } from './core/ui.mjs';
import { ICONS, LOGO } from './core/art.mjs';
import * as home from './modules/home/ui.mjs';
import * as wellness from './modules/wellness/ui.mjs';
import * as nutrition from './modules/nutrition/ui.mjs';
import * as garden from './modules/garden/ui.mjs';
import * as care from './modules/care/ui.mjs';
import * as myhealth from './modules/myhealth/ui.mjs';
import * as settings from './modules/settings/ui.mjs';
import * as onboarding from './modules/settings/onboarding.mjs';
import * as extras from './modules/extras/ui.mjs';
import * as credits from './modules/credits/ui.mjs';
import { INBOX_KINDS } from './core/contracts.mjs';

export const APP_VERSION = '0.2.2';

const TABS = [
  { route: 'home', icon: 'home', mod: home },
  { route: 'wellness', icon: 'wellness', mod: wellness },
  { route: 'nutrition', icon: 'nutrition', mod: nutrition },
  { route: 'garden', icon: 'garden', mod: garden },
  { route: 'care', icon: 'care', mod: care },
];
const MENU = [
  { route: 'myhealth', icon: 'heartPulse', mod: myhealth },
  { route: 'settings', icon: 'settings', mod: settings },
];
// Pages reached from inside the app (not tabs, not in the avatar menu). Their tab stays highlighted.
const PAGES = [
  { route: 'extras', mod: extras, parent: 'home' },
  { route: 'credits', mod: credits, parent: 'settings' },
];
const ROUTES = Object.fromEntries([...TABS, ...MENU, ...PAGES].map((r) => [r.route, r]));

export const DEFAULT_PROFILE = Object.freeze({
  id: 'me', displayName: '', unitSystem: 'metric', lang: 'en', theme: 'light', glassMl: 250,
  showHealthCard: true, ageConfirmed: false, onboardedAt: null,
});

async function openStore() {
  try {
    if (!('indexedDB' in globalThis)) throw new Error('no idb');
    const s = createIdbStore('kyrosia');
    await s.list('kyrosia.profile');
    return { store: s, persistent: true };
  } catch {
    return { store: createMemoryStore(), persistent: false };
  }
}

async function boot() {
  const { store, persistent } = await openStore();
  const bus = createEventBus();
  const consent = await createConsentService(store, bus);
  const data = createDataService(store, { isGranted: consent.isGranted });
  let profile = { ...DEFAULT_PROFILE, ...((await store.get('kyrosia.profile', 'me')) ?? {}) };
  // Base language is English (D-031). Spanish only when the user chooses it.
  const t = createI18n(profile.lang || 'en');
  const dailycare = createDailyCare(data, bus);
  const achievements = createAchievements(data, bus);

  const ctx = {
    t, bus, data, consent, dailycare, achievements, persistent, version: APP_VERSION,
    today: () => localDate(),
    get profile() { return profile; },
    async saveProfile(patch) {
      profile = { ...profile, ...patch };
      await data.put('kyrosia.profile', 'me', profile);
      if (patch.lang) t.set(patch.lang);
      if (patch.theme) applyTheme();
      return profile;
    },
    nav: (route) => { location.hash = `#/${route}`; },
    rerender: () => render(),
  };

  const applyTheme = () => { document.documentElement.dataset.theme = profile.theme === 'dark' ? 'dark' : 'light'; document.documentElement.lang = t.lang(); };
  applyTheme();

  // Shared care-action wiring: every self-care action feeds achievements (Role 11).
  const action = (kind) => (p) => achievements.recordAction(kind, p.date);
  bus.on('dailycare.updated', (p) => achievements.recordAction(p.field, p.date));
  bus.on('nutrition.meal.logged', action('meal'));
  bus.on('nutrition.brew.completed', action('brew'));
  bus.on('care.session.completed', action('care_session'));
  bus.on('activity.completed', (p) => achievements.recordAction(p.kind, p.date));
  bus.on('achievement.unlocked', (p) => toast(t('ach.unlockedToast', { name: t(`ach.${p.id}.name`) })));
  for (const r of Object.values(ROUTES)) await r.mod.init?.(ctx);

  // Shared model: turn activities finished in the Argyria pages into events (Garden + achievements).
  let inboxBusy = false;
  async function processInbox() {
    if (inboxBusy || !consent.isGranted('core.local.storage')) return;
    inboxBusy = true;
    try { await drainInbox(); } finally { inboxBusy = false; }
  }
  async function drainInbox() {
    for (const item of await data.list('kyrosia.inbox')) {
      await data.delete('kyrosia.inbox', item.id);
      if (INBOX_KINDS.includes(item.kind) && /^\d{4}-\d{2}-\d{2}$/.test(item.date ?? '')) {
        try { await bus.emit('activity.completed', { kind: item.kind, source: String(item.source ?? '').slice(0, 40), date: item.date }); } catch { /* ignore malformed */ }
      }
    }
  }
  await processInbox();
  addEventListener('pageshow', () => processInbox());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') processInbox(); });
  // Home cards, in this order (each module's optional homeCard export).
  ctx.homeCards = [wellness, garden, care, myhealth, extras].map((m) => m.homeCard).filter(Boolean);

  // ---- shell ----
  const root = document.getElementById('app');
  const main = h('main', { id: 'main', tabindex: '-1' });
  let menuOpen = false;
  const menu = h('nav', { class: 'menu', hidden: true, 'aria-label': 'Account' });
  const avatarBtn = h('button', { class: 'avatar-btn', 'aria-haspopup': 'true', 'aria-expanded': 'false', onclick: () => toggleMenu() }, svg(ICONS.user));
  const toggleMenu = (force) => {
    menuOpen = force ?? !menuOpen;
    menu.hidden = !menuOpen;
    avatarBtn.setAttribute('aria-expanded', String(menuOpen));
    if (menuOpen) menu.querySelector('a')?.focus();
  };
  document.addEventListener('click', (e) => { if (menuOpen && !menu.contains(e.target) && !avatarBtn.contains(e.target)) toggleMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) { toggleMenu(false); avatarBtn.focus(); } });
  const topbar = h('header', { class: 'topbar' }, h('div', { class: 'brand' }, svg(LOGO), 'Kyrosia'), h('div', { class: 'spacer' }), avatarBtn, menu);
  const tabbar = h('nav', { class: 'tabbar' });
  root.replaceChildren(h('a', { class: 'sr-only', href: '#main' }, 'Skip to content'), topbar, main, tabbar);

  let cleanup = null;
  let renderId = 0; // only the newest render may write to the page (hashchange + direct calls can overlap)
  async function render() {
    const my = ++renderId;
    cleanup?.(); cleanup = null;
    applyTheme();
    avatarBtn.setAttribute('aria-label', t('nav.account'));
    menu.setAttribute('aria-label', t('nav.account'));
    if (!consent.isGranted('core.local.storage') || !profile.onboardedAt || !profile.ageConfirmed) {
      topbar.hidden = false; tabbar.hidden = true;
      const view = h('div', { class: 'view' });
      main.replaceChildren(view);
      await onboarding.render(view, ctx, async () => { if (location.hash === '#/home') await render(); else location.hash = '#/home'; });
      return;
    }
    tabbar.hidden = false;
    const route = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'home';
    const r = ROUTES[route] ?? ROUTES.home;
    const activeTab = r.parent ?? r.route;
    tabbar.replaceChildren(...TABS.map((x) => h('a', { href: `#/${x.route}`, 'aria-current': x.route === activeTab ? 'page' : null }, svg(ICONS[x.icon]), t(`nav.${x.route}`))));
    menu.replaceChildren(...MENU.map((x) => h('a', { href: `#/${x.route}`, onclick: () => toggleMenu(false) }, svg(ICONS[x.icon]), t(`nav.${x.route}`))));
    document.title = `${t(`nav.${r.route}`)} · Kyrosia`;
    const view = h('div', { class: 'view' });
    if (!persistent) view.append(h('div', { class: 'banner' }, t('app.noPersistence')));
    main.replaceChildren(view); // modules that add content later (camera loop) need the view attached
    let c = null;
    try {
      c = (await r.mod.render(view, ctx)) ?? null;
    } catch (e) {
      view.append(h('div', { class: 'banner' }, t('app.renderError')));
    }
    if (my !== renderId) { c?.(); return; } // a newer render took over
    cleanup = c;
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', render);
  await render();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

boot();
