"""One-time integration patch for the Argyria and Game Lab pages (Kyrosia v0.2, stage 1).
Kept in the repo so every change to those pages is visible. Safe to re-run (idempotent).
Usage (from the kyrosia folder):  python3 tools/patch-legacy.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GATE = '<script src="../shared/kyrosia-gate.js"></script>'
CSP_BASE = ("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob:{img}; media-src 'self' data: blob:; connect-src 'self'; "
            "worker-src 'self' blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'none'")
OSM = ' https://tile.openstreetmap.org'

# page -> (Kyrosia route to return to, extra img-src, referrer policy)
PAGES = {
    'crystal-focus': ('wellness', '', 'no-referrer'),
    'relaxation-sanctuary': ('wellness', '', 'no-referrer'),
    'rhythm-motion': ('wellness', '', 'no-referrer'),
    # OpenStreetMap's tile policy asks browsers to send a Referer, so Route Lab keeps the default policy.
    'route-lab': ('wellness', OSM, 'strict-origin-when-cross-origin'),
    'nutrition-quest': ('nutrition', '', 'no-referrer'),
    'motion-lab': ('settings', '', 'no-referrer'),
    'zone-runner': ('extras', '', 'no-referrer'),
    'aether-cauldron': ('extras', '', 'no-referrer'),
    'billiards': ('extras', '', 'no-referrer'),
}

SUBS_ALL = [
    # third-party fonts -> system fonts (the pages already declare fallbacks)
    (r'\s*<link[^>]*fonts\.googleapis\.com[^>]*>', ''),
    (r'\s*<link[^>]*fonts\.gstatic\.com[^>]*>', ''),
    # per-game PWA tags: Kyrosia has one manifest and one service worker for the whole app
    (r'\s*<link rel="manifest"[^>]*>', ''),
    (r'\s*<meta name="(mobile-web-app-capable|apple-mobile-web-app-[a-z-]+|application-name)"[^>]*>', ''),
    (r'\s*<link rel="(apple-touch-icon|icon)"(?![^>]*\.\./assets/icons/)[^>]*>', ''),
    (r"\s*<script>[^<]*serviceWorker[^<]*\.register\([^<]*</script>", ''),
    (r"if\('serviceWorker' in navigator[^;\n]*?\.register\([^;\n]*?\)\.catch\(\(\)=>\{\}\)\);?", ''),
    # duplicate floating home button (the in-layout one stays) - it overlapped the page title
    (r'\s*<a id="argyria-home-return"[^>]*>[^<]*</a>', ''),
    # visible branding -> Kyrosia (CSS classes and ids keep their old names)
    (r'(<title>[^<]*?)Argyria\s*[·|]\s*', r'\1'),
    (r'(<title>[^<]*?)\s*[·|]\s*Argyria\s*</title>', r'\1</title>'),
    (r'(aria-label="[^"]*?)Argyria( main menu| menu| home)?', r'\1Kyrosia'),
    (r'>(\s*[✦✧←]\s*)Argyria( Home| Menu)?\s*<', r'>\1Kyrosia<'),
    # links to the old Argyria site -> the Kyrosia home
    (r'href="https://estefanie24\.github\.io/Argyria/"', 'href="../index.html"'),
]

SPECIFIC = {
    'route-lab': [
        # shared model: a saved walk counts as a "move" care drop
        ("renderSavedWalks(); message.textContent = 'Walk saved on this device. Use Export walks to make a backup.';",
         "renderSavedWalks(); KyrosiaGate.recordAction('move', 'route-lab'); message.textContent = 'Walk saved on this device. Use Export walks to make a backup.';"),
        ('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', '../vendor/leaflet/leaflet.css'),
        ('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', '../vendor/leaflet/leaflet.js'),
        ('https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js', '../vendor/leaflet/leaflet-heat.js'),
        # OSM now asks for the single host without a/b/c subdomains
        ('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'),
        # the referenced background file never existed -> Kyrosia navy gradient
        ('url("moonlit-garden-background.png")', 'linear-gradient(160deg,#111A2E,#1b2b4a 55%,#123d3a)'),
        # saving a walk needs the "save walks" permission; adding steps goes to Kyrosia DailyCare
        ("$('saveWalkBtn').addEventListener('click', saveCurrentWalk);",
         "$('saveWalkBtn').addEventListener('click', async () => { if (await KyrosiaGate.require('route.tracks.store')) saveCurrentWalk(); else message.textContent = 'Not saved: saving walks needs your permission (Profile & Settings).'; });\n"
         "      $('addStepsBtn').addEventListener('click', () => { if (stepCount > 0) location.href = '../index.html#/wellness?addSteps=' + Math.round(stepCount) + '&src=route-lab'; else message.textContent = 'No steps counted yet.'; });"),
        ('<button class="secondary" id="exportWalksBtn" type="button">',
         '<button class="secondary" id="addStepsBtn" type="button">Add steps to today</button>\n<button class="secondary" id="exportWalksBtn" type="button">'),
    ],
    'relaxation-sanctuary': [
        ('window.location.href = "https://estefanie24.github.io/Argyria/";', 'window.location.href = "../index.html#/wellness";'),
        # shared model: a breathing session of 30 s or more counts as a "relax" care drop
        ('function stopSession(statusMsg = "Your mindful pause is complete.") {',
         'function stopSession(statusMsg = "Your mindful pause is complete.") {\n    if (window.__kyStart && Date.now() - window.__kyStart >= 30000) KyrosiaGate.recordAction("relax", "relaxation-sanctuary");\n    window.__kyStart = 0;'),
        ('$("stop").addEventListener("click", () => stopSession());',
         '$("stop").addEventListener("click", () => stopSession());\n$("start").addEventListener("click", () => { window.__kyStart = Date.now(); });'),
    ],
    'rhythm-motion': [],
    'aether-cauldron': [
        ('href="/"', 'href="../index.html#/extras"'),
        # no-punishment tone (decision: option b). Same gameplay; score and best are kept.
        ('<h2>The cauldron is lost</h2>', '<h2>The brew fizzles…</h2>'),
    ],
    'billiards': [
        ('href="/"', 'href="../index.html#/extras"'),
        ('A vintage Mercedes-style car table', 'A vintage car table'),
    ],
}


# scripts outside index.html
FILE_SUBS = {
    'rhythm-motion/game.js': [
        # shared model: a Rhythm of Motion session of 30 s or more counts as a "move" care drop
        ('    state.running = false;\n', '    state.running = false;\n    if (state.elapsedBefore >= 30 && !state.kyReported && window.KyrosiaGate) { state.kyReported = true; KyrosiaGate.recordAction("move", "rhythm-motion"); }\n'),
    ],
    'crystal-focus/app.js': [
        # shared model: an attention hold of 10 s or more counts as a "mind" care drop
        ("function endHold() {\n", "function endHold() {\n  if (window.__kyHold && Date.now() - window.__kyHold >= 10000 && window.KyrosiaGate) KyrosiaGate.recordAction('mind', 'crystal-focus');\n  window.__kyHold = 0;\n"),
        ("breathNode.addEventListener('mousedown', startHold);", "breathNode.addEventListener('mousedown', () => { window.__kyHold = Date.now(); });\nbreathNode.addEventListener('touchstart', () => { window.__kyHold = Date.now(); });\nbreathNode.addEventListener('mousedown', startHold);"),
    ],
}


def patch_file(rel, subs):
    p = ROOT / rel
    s = p.read_text(encoding='utf-8')
    for old, new in subs:
        if new in s:
            continue
        assert old in s, f'{rel}: expected text not found: {old[:60]}'
        s = s.replace(old, new, 1)
    p.write_text(s, encoding='utf-8')
    print('patched', rel)


def patch(name, route, img, referrer):
    p = ROOT / name / 'index.html'
    s = p.read_text(encoding='utf-8')
    for pat, rep in SUBS_ALL:
        s = re.sub(pat, rep, s)
    for old, new in SPECIFIC.get(name, []):
        if new in s or (new.split('\n')[0] in s and old not in s):
            continue  # already patched
        assert old in s, f'{name}: expected text not found: {old[:60]}'
        s = s.replace(old, new)
    # back links -> the matching Kyrosia tab
    s = re.sub(r'href="\.\./index\.html"', f'href="../index.html#/{route}"', s)
    if 'kyrosia-gate.js' not in s:
        head = (f'<meta http-equiv="Content-Security-Policy" content="{CSP_BASE.format(img=img)}">\n'
                f'<meta name="referrer" content="{referrer}">\n'
                f'{GATE.replace("></script>", f" data-back=\"{route}\"></script>")}\n')
        head += '<link rel="icon" type="image/png" href="../assets/icons/icon-192.png">\n'
        s = re.sub(r'(<meta charset="[^"]+">)', r'\1\n' + head.replace('\\', '\\\\'), s, count=1, flags=re.I)
    p.write_text(s, encoding='utf-8')
    print('patched', name)


if __name__ == '__main__':
    for n, (route, img, ref) in PAGES.items():
        patch(n, route, img, ref)
    for rel, subs in FILE_SUBS.items():
        patch_file(rel, subs)
    for f in ['zone-runner/manifest.json', 'zone-runner/sw.js']:
        (ROOT / f).unlink(missing_ok=True)
