// Credits and academic use (shell page, reached from Profile & Settings).
// Every attribution the project needs is listed here (see docs/CREDITS.md for the same list).
import { h, card, pageHeader } from '../../core/ui.mjs';

const AUTHOR = 'Estefanie Piedrasanta'; // proper noun, not translated
// Names, licences and URLs are proper nouns/identifiers: kept as data, not translated.
const SOFTWARE = [
  ['MediaPipe Tasks Vision', 'Google · Apache-2.0', 'https://github.com/google-ai-edge/mediapipe'],
  ['three.js r128', 'three.js authors · MIT', 'https://threejs.org'],
  ['Leaflet 1.9.4', 'Vladimir Agafonkin and contributors · BSD-2-Clause', 'https://leafletjs.com'],
  ['Leaflet.heat 0.2.0', 'Vladimir Agafonkin · BSD-2-Clause', 'https://github.com/Leaflet/Leaflet.heat'],
];
const MAPS = [['OpenStreetMap', '© OpenStreetMap contributors · ODbL', 'https://www.openstreetmap.org/copyright']];
const SCIENCE = [
  ['GVHMR', 'Shen Z., Pi H., Xia Y., et al. World-Grounded Human Motion Recovery via Gravity-View Coordinates. SIGGRAPH Asia 2024.', 'https://zju3dv.github.io/gvhmr'],
  ['SMPL', 'Loper M., Mahmood N., Romero J., Pons-Moll G., Black M. J. SMPL: A Skinned Multi-Person Linear Model. ACM TOG 2015.', 'https://smpl.is.tue.mpg.de'],
  ['SMPL-X', 'Pavlakos G., Choutas V., Ghorbani N., et al. Expressive Body Capture: 3D Hands, Face, and Body from a Single Image. CVPR 2019.', 'https://smpl-x.is.tue.mpg.de'],
];

const linkList = (rows) => h('ul', { class: 'list' }, rows.map(([name, who, url]) => h('li', {},
  h('strong', {}, name), h('p', { class: 'note' }, who), h('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, url))));

export async function render(main, ctx) {
  const { t } = ctx;
  main.append(pageHeader(t('credits.title'), t('credits.sub')));
  main.append(h('div', { class: 'banner' }, t('credits.academic')));
  main.append(card(h('h2', {}, t('credits.author')), h('p', { class: 'stat', style: { fontSize: '1.3rem' } }, AUTHOR), h('p', { class: 'note' }, t('credits.authorText'))));
  main.append(card(h('h2', {}, t('credits.art')), h('p', {}, t('credits.artText'))));
  main.append(card(h('h2', {}, t('credits.software')), linkList(SOFTWARE)));
  main.append(card(h('h2', {}, t('credits.maps')), linkList(MAPS)));
  main.append(card(h('h2', {}, t('credits.science')), linkList(SCIENCE)));
  main.append(card(h('h2', {}, t('credits.origin')), h('p', {}, t('credits.originText'))));
}
