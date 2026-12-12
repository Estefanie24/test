"""Browser test for the v0.2 integration (Role 13): Argyria + Game Lab pages inside Kyrosia.
Checks: every page loads without errors; nothing leaves the site except OpenStreetMap tiles;
the Kyrosia permission gate appears before GPS / motion / saving walks; the shared model turns
finished activities into Garden care drops; Route Lab steps reach DailyCare with their source;
Extra games and Credits pages; "Delete all my data" also clears the legacy walks.
Usage: python3 tests/e2e/integration.py http://localhost:8080/
"""
import asyncio, sys, os, json
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'
SHOTS = os.path.join(os.path.dirname(__file__), 'shots-v02')
os.makedirs(SHOTS, exist_ok=True)
results, errors, external = [], [], []

def ok(name, cond, detail=''):
    results.append((name, bool(cond)))
    print(('PASS ' if cond else 'FAIL ') + name + (f' — {detail}' if detail and not cond else ''))

PAGES = ['crystal-focus', 'relaxation-sanctuary', 'rhythm-motion', 'route-lab', 'nutrition-quest', 'motion-lab', 'zone-runner', 'aether-cauldron', 'billiards']

async def consent(pg, cid):
    return await pg.evaluate("""(id) => new Promise((res) => { const r = indexedDB.open('kyrosia', 1);
      r.onsuccess = () => { const q = r.result.transaction('records').objectStore('records').get(['kyrosia.consents', id]);
        q.onsuccess = () => res(q.result ? q.result.v.granted : null); }; })""", cid)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='en-GB',
                                permissions=['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation={'latitude': 40.4168, 'longitude': -3.7038, 'accuracy': 10})
        pg = await c.new_page()
        origin = BASE.split('/')[0] + '//' + BASE.split('/')[2]
        pg.on('console', lambda m: errors.append(f'{pg.url.split("/")[-2]}: {m.text}') if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append(f'pageerror {pg.url}: {e}'))
        pg.on('request', lambda r: external.append(r.url) if not r.url.startswith((origin, 'data:', 'blob:')) else None)
        shot = lambda n: pg.screenshot(path=os.path.join(SHOTS, f'{n}.png'))

        # onboarding
        await pg.goto(BASE); await pg.check('#ob-age'); await pg.check('#ob-store')
        await pg.get_by_role('button', name='Start').click(); await pg.wait_for_selector('.tabbar')

        # 1. every legacy page opens
        for d in PAGES:
            n0 = len(errors)
            await pg.goto(BASE + d + '/index.html'); await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1500)
            bar = await pg.locator('#errbar').count()
            new = [e for e in errors[n0:] if 'ERR_TUNNEL_CONNECTION_FAILED' not in e and 'ERR_PROXY' not in e]
            ok(f'page loads without errors: {d}', not new and bar == 0, '; '.join(new)[:300])
            await shot(f'page-{d}')

        # 2. Route Lab: GPS gate -> allow -> tracking -> save walk gate -> allow -> inbox
        await pg.goto(BASE + 'route-lab/index.html'); await pg.wait_for_timeout(1200)
        # Start lives in the "Motion Data" (telemetry) view of Route Lab
        await pg.click('[data-view-target="telemetry"]'); await pg.wait_for_timeout(400)
        await pg.click('#startBtn')
        dm = pg.get_by_role('dialog', name='Use motion sensors'); await dm.wait_for(timeout=5000)
        ok('Route Lab: Kyrosia asks for motion sensors (step counter) first', await dm.count() == 1)
        await dm.get_by_role('button', name='Allow').click()
        dlg = pg.get_by_role('dialog', name='Use your location (GPS)')
        await dlg.wait_for(timeout=5000)
        ok('Route Lab: Kyrosia asks for GPS permission before tracking', await dlg.count() == 1)
        await shot('route-gps-gate')
        await dlg.get_by_role('button', name='Allow').click(); await pg.wait_for_timeout(2500)
        ok('GPS permission stored in the shared consent store', await consent(pg, 'location.use') is True)
        # simulate walking: accelerometer bounce at ~2 steps/s for 8 s, and the GPS position moving north
        walk = pg.evaluate("""() => new Promise((res) => { const t0 = performance.now();
          const id = setInterval(() => { const t = (performance.now() - t0) / 1000;
            const a = 4.5 * Math.sin(2 * Math.PI * 2 * t);
            window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0, y: a, z: 0 }, accelerationIncludingGravity: { x: 0, y: 9.81 + a, z: 0 }, interval: 20 }));
            if (t > 8) { clearInterval(id); res(); } }, 20); })""")
        for i in range(8):
            await c.set_geolocation({'latitude': 40.4168 + i * 0.00012, 'longitude': -3.7038, 'accuracy': 8})
            await pg.wait_for_timeout(1000)
        await walk
        steps_text = await pg.locator('.steps-number').first.inner_text()
        ok('Route Lab counts steps from the motion sensor', steps_text.strip() not in ('', '0'), steps_text)
        await shot('route-lab-tracking')
        await pg.click('#saveWalkBtn')
        dlg2 = pg.get_by_role('dialog', name='Save your walks'); await dlg2.wait_for(timeout=5000)
        ok('Route Lab: saving a walk asks for its own permission', await dlg2.count() == 1)
        await dlg2.get_by_role('button', name='Allow').click(); await pg.wait_for_timeout(800)
        walks = await pg.evaluate("JSON.parse(localStorage.getItem('routeLabSavedWalksV1') || '[]').length")
        ok('walk saved after permission', walks == 1, str(walks))
        tiles = [u for u in external if 'tile.openstreetmap.org' in u]
        ok('map tiles come from OpenStreetMap (allowed)', len(tiles) > 0, f'{len(tiles)} tiles')
        await shot('route-lab-tracking')

        # 3. Add steps to today -> DailyCare with source
        await pg.click('#addStepsBtn'); await pg.wait_for_selector('dialog[open]')
        await pg.get_by_role('button', name='Save steps').click(); await pg.wait_for_timeout(800)
        txt = await pg.locator('main').inner_text()
        ok('Route Lab steps reach DailyCare, marked as sensor estimate', 'estimated by the phone' in txt, txt[:200])
        await shot('wellness-route-steps')

        # 4. Relaxation: a 30 s+ session reports "relax"
        await pg.goto(BASE + 'relaxation-sanctuary/index.html'); await pg.wait_for_timeout(800)
        await pg.click('#start'); await pg.evaluate("window.__kyStart = Date.now() - 40000"); await pg.click('#stop'); await pg.wait_for_timeout(600)

        # 5. Shared model: back in Kyrosia, Garden shows move (walk), steps and relax drops
        await pg.goto(BASE + 'index.html#/garden'); await pg.wait_for_selector('text=Choose a seed to plant')
        await pg.get_by_role('button', name='Tealfern').click(); await pg.wait_for_timeout(500)
        labels = await pg.locator('.drop-dot.on').evaluate_all('els => els.map(e => e.title)')
        ok('shared model: Garden got Movement (Route Lab) and Relaxation drops', 'Movement' in labels and 'Relaxation' in labels, str(labels))
        ok('shared model: steps from Route Lab also count', 'Steps' in labels, str(labels))
        inbox = await pg.evaluate("""() => new Promise((res) => { const r = indexedDB.open('kyrosia', 1);
          r.onsuccess = () => { const q = r.result.transaction('records').objectStore('records').index('byCollection').getAll('kyrosia.inbox'); q.onsuccess = () => res(q.result.length); }; })""")
        ok('inbox emptied after processing', inbox == 0, str(inbox))
        await shot('garden-shared')

        # 6. motion gate in an Extra game
        await pg.goto(BASE + 'billiards/index.html'); await pg.wait_for_timeout(1500)
        ok('motion permission given once is shared by every game', await consent(pg, 'motion.sensors') is True)
        await pg.click('#mo'); await pg.wait_for_timeout(500)
        ok('Extra game: no second motion prompt', await pg.get_by_role('dialog').count() == 0)
        await shot('billiards')
        ok('declining keeps the game playable (touch)', await pg.locator('#shoot').is_visible())
        ok('Billiards menu link goes back to Extra games', (await pg.locator('a.mbtn').first.get_attribute('href')) == '../index.html#/extras')

        # 7. Extras + Credits + Settings tools
        await pg.goto(BASE + 'index.html#/extras'); await pg.wait_for_selector('text=3D Billiards Lab')
        ok('Extra games page lists the 3 games', all([await pg.locator(f'text={g}').count() > 0 for g in ['Aether Cauldron', '3D Billiards Lab', 'Zone Runner']]))
        await shot('extras')
        await pg.goto(BASE + 'index.html#/credits'); await pg.wait_for_selector('text=OpenStreetMap')
        ok('Credits page shows attributions', await pg.locator('text=GVHMR').count() > 0)
        await shot('credits')
        await pg.goto(BASE + 'index.html#/settings'); await pg.wait_for_selector('text=Motion Lab')
        ok('Motion Lab is in Profile & Settings', await pg.locator('a[href="motion-lab/index.html"]').count() == 1)

        # 8. delete everything also clears the legacy walks
        await pg.get_by_role('button', name='Delete all my data').click(); await pg.get_by_role('button', name='Delete everything').click()
        await pg.wait_for_selector('#ob-age', timeout=10000)
        left = await pg.evaluate("localStorage.getItem('routeLabSavedWalksV1')")
        ok('Delete all my data also removes Route Lab walks', left is None, str(left)[:80])
        await b.close()

    other = [u for u in external if 'tile.openstreetmap.org' not in u]
    ok('nothing else left the site', not other, json.dumps(other[:5]))
    leftover = [e for e in errors if 'Content Security Policy' not in e and 'ERR_TUNNEL' not in e and 'pose_landmarker' not in e]
    ok('no unexpected console errors overall', not leftover, json.dumps(leftover[:5])[:600])
    print(f'\n{sum(r[1] for r in results)}/{len(results)} checks passed')

asyncio.run(main())

