// Code-drawn line chart (SVG string, no dependencies, no third-party requests). Single neutral colour,
// no good/bad colouring, no goal lines: progress is shown, never judged.
// Theming through CSS variables with light-theme fallbacks (Soft Ivory / Midnight Navy defaults, A4).

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayNum = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86_400_000; };
const clean = (v) => Math.round(v * 1e6) / 1e6;

function niceStep(range, n) {
  const raw = range / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

export function yScale(values) {
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.08;
  min -= pad; max += pad;
  const step = niceStep(max - min, 4);
  const lo = clean(Math.floor(min / step) * step);
  const hi = clean(Math.ceil(max / step) * step);
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(clean(v));
  return { lo, hi, ticks };
}

// Accessible text alternative for the chart (render next to / instead of the SVG).
export function chartTable(points, { unit = '', decimals = 1 } = {}) {
  return [...points].sort((a, b) => (a.date < b.date ? -1 : 1)).map((p) => ({
    date: p.date, value: Number(p.value.toFixed(decimals)), unit,
  }));
}

export function renderLineChartSVG({ points, title, desc = '', unit = '', width = 640, height = 320, decimals = 1, idPrefix = 'kc' }) {
  if (!points || !points.length) return '';
  const pts = [...points].filter((p) => Number.isFinite(p.value)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (!pts.length) return '';
  const m = { l: 52, r: 16, t: 16, b: 36 };
  const w = width - m.l - m.r;
  const h = height - m.t - m.b;
  const { lo, hi, ticks } = yScale(pts.map((p) => p.value));
  const d0 = dayNum(pts[0].date);
  const d1 = dayNum(pts[pts.length - 1].date);
  const x = (iso) => (d1 === d0 ? m.l + w / 2 : m.l + ((dayNum(iso) - d0) / (d1 - d0)) * w);
  const y = (v) => m.t + h - ((v - lo) / (hi - lo)) * h;
  const f = (n) => n.toFixed(1);

  const line = 'var(--kyrosia-chart-line,#1F3A5F)';
  const grid = 'var(--kyrosia-chart-grid,#D9D4C7)';
  const text = 'var(--kyrosia-chart-text,#1F3A5F)';
  const tid = `${idPrefix}-t`;
  const did = `${idPrefix}-d`;

  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-labelledby="${tid} ${did}" font-family="inherit" font-size="12">`;
  s += `<title id="${tid}">${esc(title)}</title><desc id="${did}">${esc(desc)}</desc>`;
  for (const t of ticks) {
    s += `<line x1="${m.l}" x2="${m.l + w}" y1="${f(y(t))}" y2="${f(y(t))}" stroke="${grid}" stroke-width="1"/>`;
    s += `<text x="${m.l - 8}" y="${f(y(t) + 4)}" text-anchor="end" fill="${text}">${esc(Number(t.toFixed(decimals)))}</text>`;
  }
  if (unit) s += `<text x="${m.l - 8}" y="${m.t - 4}" text-anchor="end" fill="${text}">${esc(unit)}</text>`;
  const first = pts[0].date;
  const last = pts[pts.length - 1].date;
  s += `<text x="${f(x(first))}" y="${height - 12}" text-anchor="${first === last ? 'middle' : 'start'}" fill="${text}">${esc(first)}</text>`;
  if (first !== last) s += `<text x="${f(x(last))}" y="${height - 12}" text-anchor="end" fill="${text}">${esc(last)}</text>`;
  if (pts.length > 1) {
    s += `<polyline fill="none" stroke="${line}" stroke-width="2" stroke-linejoin="round" points="${pts.map((p) => `${f(x(p.date))},${f(y(p.value))}`).join(' ')}"/>`;
  }
  for (const p of pts) {
    const id = p.id ? ` data-id="${esc(p.id)}"` : '';
    s += `<circle cx="${f(x(p.date))}" cy="${f(y(p.value))}" r="4" fill="${line}"${id}><title>${esc(p.date)}: ${esc(p.value.toFixed(decimals))} ${esc(unit)}</title></circle>`;
  }
  return s + '</svg>';
}
