// Extra games (shell page, reached from Home). Games without a clear health goal. They do not feed
// the Garden or achievements (they never report to the shared inbox).
import { h, card, pageHeader } from '../../core/ui.mjs';

export const EXTRA_GAMES = Object.freeze([
  { id: 'aether-cauldron', href: 'aether-cauldron/index.html', img: null, motion: true },
  { id: 'billiards', href: 'billiards/index.html', img: null, motion: true },
  { id: 'zone-runner', href: 'zone-runner/index.html', img: null, motion: true },
]);

export async function homeCard(ctx) {
  const { t } = ctx;
  return card(h('div', { class: 'row between' }, h('h2', {}, t('extras.title')), h('a', { href: '#/extras' }, t('common.open'))),
    h('p', { class: 'note' }, t('extras.homeLine')));
}

export async function render(main, ctx) {
  const { t } = ctx;
  main.append(pageHeader(t('extras.title'), t('extras.sub')));
  main.append(h('div', { class: 'banner info' }, t('extras.note')));
  main.append(card(h('ul', { class: 'list' }, EXTRA_GAMES.map((g) => h('li', {},
    h('a', { href: g.href, class: 'row between', style: { textDecoration: 'none', color: 'inherit' } },
      h('div', {}, h('strong', {}, t(`extras.${g.id}`)), h('p', { class: 'note' }, t(`extras.${g.id}.desc`))),
      h('span', { class: 'btn' }, t('common.play'))))))));
}
