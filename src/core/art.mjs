// Code-drawn art (Role 01): icons, garden plants per stage, placeholder flask, achievement badges.
// All colours come from the confirmed palette via CSS variables. These strings are trusted markup.

const I = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;

export const ICONS = {
  home: I('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>'),
  wellness: I('<path d="M12 21c-4.5-2.6-8-6-8-10.2A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 8 2.8C20 15 16.5 18.4 12 21Z"/><path d="M8 12h2.5l1.2-2.2 1.8 4.4 1.2-2.2H16"/>'),
  nutrition: I('<path d="M9.5 3h5"/><path d="M10.5 3v5.2L6 17a3 3 0 0 0 2.7 4h6.6A3 3 0 0 0 18 17l-4.5-8.8V3"/><path d="M7.8 14h8.4"/>'),
  garden: I('<path d="M12 21v-8"/><path d="M12 13c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5Z"/><path d="M12 15.5c0-3.2-2.4-5.2-5.6-5.2 0 3.2 2.4 5.2 5.6 5.2Z"/><path d="M7 21h10"/>'),
  care: I('<path d="M12 6.5a2.5 2.5 0 1 0 0-.01"/><path d="M12 9v6"/><path d="M7 11.5l5-1.5 5 1.5"/><path d="M9 21l3-6 3 6"/>'),
  drop: I('<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z"/>'),
  moon: I('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>'),
  path: I('<path d="M7 20c0-3 3-3.5 3-6.5S7 9.5 7 7"/><path d="M14 20c0-2 2-3 2-5"/><circle cx="7" cy="4.5" r="1.2"/><circle cx="17" cy="11.5" r="1.2"/>'),
  leaf: I('<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19 13 11"/>'),
  flask: I('<path d="M9.5 3h5M10.5 3v5L6 17a3 3 0 0 0 2.7 4h6.6A3 3 0 0 0 18 17l-4.5-9V3"/>'),
  wave: I('<path d="M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/>'),
  seed: I('<ellipse cx="12" cy="13" rx="4" ry="5.5"/><path d="M12 7.5c0-2 1-3 2.5-3.5"/>'),
  bloom: I('<circle cx="12" cy="10" r="2.2"/><path d="M12 7.8c-1.5-3 1.5-3 0 0M14.2 10c3-1.5 3 1.5 0 0M12 12.2c1.5 3-1.5 3 0 0M9.8 10c-3 1.5-3-1.5 0 0"/><path d="M12 12.5V21"/>'),
  star: I('<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/>'),
  crystal: I('<path d="M12 3 18 9l-6 12L6 9Z"/><path d="M6 9h12M12 3v18"/>'),
  sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  user: I('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'),
  heartPulse: I('<path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.2 12 20 12 20Z"/>'),
  settings: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 5V5a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11h.1a2 2 0 1 1 0 4Z"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  minus: I('<path d="M5 12h14"/>'),
  check: I('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  alert: I('<path d="M12 3 2.5 20h19Z"/><path d="M12 10v4.5M12 17.5v.1"/>'),
  stop: I('<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8Z"/><path d="M9 12h6"/>'),
  eye: I('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
  camera: I('<path d="M3 8h3.5L8 5.5h8L17.5 8H21v11H3Z"/><circle cx="12" cy="13" r="3.5"/>'),
  record: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="currentColor"/></svg>',
  back: I('<path d="M15 5l-7 7 7 7"/>'),
  // Care exercises (v0.3): distinct figure icons
  exArm: I('<circle cx="12" cy="4.5" r="1.8"/><path d="M12 7v7.5M12 14.5l-3 6M12 14.5l3 6M12 9l-4.5 2.5M12 9l7.5-2"/>'),
  exSquat: I('<circle cx="12" cy="4.5" r="1.8"/><path d="M12 7v5.5M12 9l-4 1.5M12 9l4 1.5M12 12.5l-3.5 2.5 1 5.5M12 12.5l3.5 2.5-1 5.5"/>'),
  exMarch: I('<circle cx="12" cy="4.5" r="1.8"/><path d="M12 7v6.5M12 9l-3.5 3M12 9l3.5 3M12 13.5l-2.5 7M12 13.5l4 1.5-1 3.5"/>'),
  share: I('<circle cx="18" cy="5.5" r="2.2"/><circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M8 11l8-4.5M8 13l8 4.5"/>'),
  close: I('<path d="M6 6l12 12M18 6 6 18"/>'),
};

// Status icons so colour is never the only carrier of meaning (rehab feedback).
export const STATUS_ICON = { green: ICONS.check, yellow: ICONS.alert, red: ICONS.stop, unknown: ICONS.eye };

const SPECIES_COL = {
  moonpetal: ['var(--k-lavender)', '#7E6BC9'],
  tealfern: ['var(--k-teal)', '#1E8C84'],
  goldbloom: ['var(--k-gold)', '#C99A3E'],
  'crystal-lily': ['var(--k-crystal)', '#4E97CB'],
};

// Plant per stage 0..4. Luminous adds a glow. No wilted state exists (no-punishment rule).
export function plantSVG(species, stage, { size = 96 } = {}) {
  const [c1, c2] = SPECIES_COL[species] ?? SPECIES_COL.tealfern;
  const leaf = 'var(--k-leaf)';
  const soil = `<ellipse cx="50" cy="90" rx="30" ry="6" fill="var(--k-soil)"/>`;
  let body = '';
  if (stage === 0) body = `<ellipse cx="50" cy="84" rx="7" ry="5" fill="${c2}"/><path d="M50 79c0-4 2-6 5-7" stroke="${leaf}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  if (stage >= 1) body += `<path d="M50 88V${stage >= 2 ? 46 : 66}" stroke="${leaf}" stroke-width="3.5" stroke-linecap="round"/><path d="M50 74c-12 0-17-8-17-14 10 0 17 5 17 14Z" fill="${leaf}"/><path d="M50 70c12 0 17-8 17-14-10 0-17 5-17 14Z" fill="${leaf}" opacity=".85"/>`;
  if (stage === 2) body += `<ellipse cx="50" cy="40" rx="8" ry="11" fill="${c1}"/><path d="M44 46c2-6 4-8 6-14 2 6 4 8 6 14" fill="${c2}"/>`;
  if (stage >= 3) {
    const petals = [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="50" cy="26" rx="8" ry="14" fill="${c1}" transform="rotate(${a} 50 40)" opacity=".95"/>`).join('');
    body += `${petals}<circle cx="50" cy="40" r="7" fill="${c2}"/><circle cx="50" cy="40" r="3" fill="var(--k-ivory)"/>`;
  }
  const glow = stage >= 4 ? `<circle cx="50" cy="40" r="34" fill="${c1}" opacity=".18"/><circle cx="50" cy="40" r="24" fill="${c1}" opacity=".18"/>
    <g fill="var(--k-gold)"><circle cx="20" cy="22" r="1.8"/><circle cx="82" cy="30" r="1.5"/><circle cx="74" cy="10" r="1.2"/><circle cx="28" cy="58" r="1.2"/></g>` : '';
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" role="img">${glow}${soil}${body}</svg>`;
}

// Placeholder flask for potions whose art is pending regeneration.
export function flaskSVG(hue = '#A995E8') {
  return `<svg viewBox="0 0 100 120"><defs><radialGradient id="fg" cx="50%" cy="65%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="${hue}" stop-opacity=".85"/><stop offset="1" stop-color="${hue}" stop-opacity=".35"/></radialGradient></defs>
  <rect x="40" y="6" width="20" height="10" rx="3" fill="#8A8FA3"/><path d="M43 16h14v20c14 6 22 18 22 34a29 29 0 0 1-58 0c0-16 8-28 22-34Z" fill="url(#fg)" stroke="#C9CCD8" stroke-width="2"/>
  <path d="M38 70c4-8 9-8 12 0s8 8 12 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/></svg>`;
}

// Brand mark: crystal leaf in a ring (used for icon + header).
export const LOGO = `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="none" stroke="var(--k-teal)" stroke-width="3"/>
<path d="M32 12 44 30 32 52 20 30Z" fill="var(--k-crystal)" opacity=".9"/><path d="M32 12v40M20 30h24" stroke="var(--k-ivory)" stroke-width="1.6" opacity=".9"/>
<circle cx="47" cy="17" r="2.6" fill="var(--k-gold)"/></svg>`;
