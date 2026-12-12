// Link integrity (Role 13): every local file referenced by an HTML/CSS/JS file must exist with the
// EXACT same upper/lower case. GitHub Pages is case-sensitive; Windows and macOS are not, so this
// class of bug (e.g. "assets/images" vs "assets/Images") only shows up after publishing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tests', 'docs', 'tools', 'contracts']);
const files = [];
const walk = (p) => { for (const f of readdirSync(p)) { const fp = join(p, f); if (statSync(fp).isDirectory()) { if (!SKIP_DIRS.has(f)) walk(fp); } else files.push(relative(root, fp).split('\\').join('/')); } };
walk(root);
const exists = new Set(files);
const dirs = new Set(files.flatMap((f) => { const parts = f.split('/'); return parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/')); }));

function refs(file, text) {
  const out = [];
  const add = (u) => {
    if (!u || /^(https?:|data:|blob:|mailto:|#|javascript:|about:)/.test(u) || u.includes('${') || u.includes('{')) return;
    out.push(u.split('#')[0].split('?')[0]);
  };
  if (file.endsWith('.html')) for (const m of text.matchAll(/\b(?:src|href)\s*=\s*"([^"]+)"/g)) add(m[1]);
  if (/\.(html|css)$/.test(file)) for (const m of text.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) add(m[1]);
  if (/\.(mjs|js)$/.test(file)) {
    for (const m of text.matchAll(/\bimport\s[^'"]*['"](\.{1,2}\/[^'"]+)['"]/g)) add(m[1]);
    for (const m of text.matchAll(/\bart:\s*'([^']+)'/g)) out.push(m[1]);            // module art paths (relative to the app root)
    for (const m of text.matchAll(/\bhref:\s*'([a-z-]+\/index\.html)'/g)) out.push(m[1]); // module links (relative to the app root)
  }
  return out;
}

test('every local reference resolves to an existing file (case-sensitive)', () => {
  const missing = [];
  for (const f of files.filter((x) => /\.(html|css|mjs|js)$/.test(x) && !x.endsWith('.min.js') && !x.startsWith('vendor/'))) {
    const text = readFileSync(join(root, f), 'utf8');
    for (const r of refs(f, text)) {
      if (!r) continue;
      const fromRoot = /^(assets|[a-z-]+\/index\.html$)/.test(r) && f.startsWith('src/');
      let p = fromRoot ? posix.normalize(r) : posix.normalize(posix.join(posix.dirname(f), r));
      if (p.endsWith('/')) p += 'index.html';
      if (!exists.has(p) && !(dirs.has(p) && exists.has(p + '/index.html'))) missing.push(`${f} -> ${r}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('no page loads anything from a third party (except OpenStreetMap tiles in Route Lab)', () => {
  const bad = [];
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    const text = readFileSync(join(root, f), 'utf8');
    for (const m of text.matchAll(/<(?:script|link|img|audio|video|source|iframe)\b[^>]*\b(?:src|href)\s*=\s*"(https?:[^"]+)"/g)) bad.push(`${f}: ${m[1]}`);
    if (/fonts\.googleapis|unpkg\.com|cdn\.jsdelivr|cdnjs/.test(text)) bad.push(`${f}: CDN reference`);
  }
  assert.deepEqual(bad, []);
});

test('every Argyria / Game Lab page has the CSP and the Kyrosia permission gate first', () => {
  for (const d of ['crystal-focus', 'relaxation-sanctuary', 'rhythm-motion', 'route-lab', 'nutrition-quest', 'motion-lab', 'zone-runner', 'aether-cauldron', 'billiards']) {
    const s = readFileSync(join(root, d, 'index.html'), 'utf8');
    assert.match(s, /Content-Security-Policy[^>]*connect-src 'self'/, d);
    const gate = s.indexOf('kyrosia-gate.js'), firstScript = s.search(/<script(?![^>]*kyrosia-gate)/);
    assert.ok(gate > 0 && (firstScript < 0 || gate < firstScript), `${d}: gate must be the first script`);
  }
});

test('every classic script parses (the shared gate and the legacy page scripts)', async () => {
  const { execFileSync } = await import('node:child_process');
  for (const f of ['shared/kyrosia-gate.js', 'rhythm-motion/game.js', 'crystal-focus/app.js']) {
    assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', join(root, f)], { stdio: 'pipe' }), f);
  }
});
