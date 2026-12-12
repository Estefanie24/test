// Home (Role 01 shell page). Composes the cards that modules expose through their optional
// `homeCard(ctx)` export (the module interface). Home never imports another module's code.
import { h, card } from '../../core/ui.mjs';

export async function render(main, ctx) {
  const { t, profile } = ctx;
  const hour = new Date().getHours();
  const greet = t(hour < 12 ? 'home.morning' : hour < 19 ? 'home.afternoon' : 'home.evening');
  main.append(h('section', { class: 'card hero' },
    h('h1', {}, profile.displayName ? `${greet}, ${profile.displayName}` : greet),
    h('p', { class: 'sub' }, t('app.tagline'))));

  for (const make of ctx.homeCards) {
    try { const el = await make(ctx); if (el) main.append(el); } catch { /* one card failing must not break Home */ }
  }

  const un = await ctx.achievements.unlocked();
  main.append(card(h('h2', {}, t('home.achievements')),
    un.length ? h('p', {}, t('home.achCount', { n: un.length })) : h('p', { class: 'note' }, t('home.achNone')),
    h('a', { href: '#/garden' }, t('home.seeAll'))));
}
