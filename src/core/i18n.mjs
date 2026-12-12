// i18n (Role 01). English is the source; Spanish is the first translation. Missing keys fall back
// to English, then to the key itself (visible, so gaps are easy to spot in testing).
import en from '../i18n/en.mjs';
import es from '../i18n/es.mjs';
import zhTW from '../i18n/zh-TW.mjs';

// English is the base (D-031); other languages hold only what the user asked to translate.
export const LANGS = Object.freeze({ en, es, 'zh-TW': zhTW });

export function createI18n(lang = 'en') {
  let cur = LANGS[lang] ? lang : 'en';
  const t = (key, params) => {
    let s = LANGS[cur][key] ?? en[key] ?? key;
    if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };
  t.lang = () => cur;
  t.set = (l) => { if (LANGS[l]) cur = l; };
  t.num = (n, opts) => new Intl.NumberFormat(cur, opts).format(n);
  t.date = (iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat(cur, { timeZone: 'UTC', ...opts }).format(new Date(`${iso}T00:00:00Z`));
  return t;
}
