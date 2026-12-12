"""Browser smoke test (Role 13). Headless Chrome at phone size against a local server.
Checks: every screen renders, core flows work, no console errors, no CSP violations except the
expected blocked MediaPipe metrics call, and NO request leaves the app's origin.
Usage: python3 tests/e2e/smoke.py http://localhost:8080/ [--with-model]  (screenshots go to tests/e2e/shots/)
"""
import asyncio, sys, os, json
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'
WITH_MODEL = '--with-model' in sys.argv
SHOTS = os.path.join(os.path.dirname(__file__), 'shots')
os.makedirs(SHOTS, exist_ok=True)
results, errors, external, csp = [], [], [], []

def ok(name, cond, detail=''):
    results.append((name, bool(cond), detail))
    print(('PASS ' if cond else 'FAIL ') + name + (f' — {detail}' if detail and not cond else ''))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        c = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, permissions=['camera'], locale='en-GB')
        pg = await c.new_page()
        origin = BASE.split('/')[0] + '//' + BASE.split('/')[2]
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        pg.on('request', lambda r: external.append(r.url) if not (r.url.startswith(origin) or r.url.startswith('data:') or r.url.startswith('blob:')) else None)
        async def shot(n): await pg.screenshot(path=os.path.join(SHOTS, f'{n}.png'))

        await pg.goto(BASE)
        await pg.wait_for_selector('text=Welcome to Kyrosia')
        await shot('01-onboarding')
        start = pg.get_by_role('button', name='Start')
        ok('onboarding: Start disabled until both boxes ticked', await start.is_disabled())
        await pg.check('#ob-age'); await pg.check('#ob-store')
        await start.click()
        await pg.wait_for_selector('.tabbar a[aria-current="page"]')
        ok('home renders after onboarding', await pg.locator('h1').first.inner_text() != '')
        await pg.wait_for_timeout(600)
        n = await pg.locator('text=Today’s care').count()
        ok('home shows each card once (no double render)', n == 1, f'got {n}')
        await shot('02-home')

        # DailyCare via Wellness
        await pg.click('.tabbar >> text=Wellness')
        await pg.wait_for_selector('text=Today’s care')
        await pg.get_by_role('button', name='Add a glass of 250 millilitres').click()
        await pg.wait_for_timeout(300)
        ok('water add shows 250 ml', '250' in await pg.locator('.stat').first.inner_text())
        await pg.fill('#dc-sleep', '7.5'); await pg.locator('#dc-sleep').locator('xpath=../..').get_by_role('button', name='Save').click()
        await pg.wait_for_timeout(300)
        await pg.fill('#dc-steps', '4200'); await pg.locator('#dc-steps').locator('xpath=../..').get_by_role('button', name='Save').click()
        await pg.wait_for_timeout(400)
        await shot('03-wellness')

        # Garden
        await pg.click('.tabbar >> text=Garden')
        await pg.wait_for_selector('text=Choose a seed to plant')
        await pg.get_by_role('button', name='Moonpetal').click()
        await pg.wait_for_timeout(400)
        ok('garden: seed planted', await pg.locator('.garden-bed .plant').count() == 1)
        await pg.click('.tabbar >> text=Wellness'); await pg.get_by_role('button', name='Add a glass of 250 millilitres').click(); await pg.wait_for_timeout(300)
        await pg.click('.tabbar >> text=Garden'); await pg.wait_for_selector('.garden-bed')
        drops = await pg.locator('.drop-dot.on').count()
        ok('garden: today shows care drops (water, sleep, steps)', drops == 3, f'got {drops}')
        badges = await pg.locator('.badge:not(.off)').count()
        ok('achievements unlocked (first drop/rest/steps/seed)', badges >= 4, f'got {badges}')
        await shot('04-garden')

        # Nutrition journal + brew
        await pg.click('.tabbar >> text=Nutrition')
        await pg.wait_for_selector('text=Log a meal')
        await pg.get_by_role('button', name='Eggs').click(); await pg.get_by_role('button', name='Avocado toast').click()
        await pg.get_by_role('button', name='Log meal').click()
        await pg.wait_for_selector('text=Recent meals'); await pg.wait_for_timeout(300)
        ok('meal logged', await pg.locator('.list li').count() == 1)
        await shot('05-nutrition-journal')
        await pg.get_by_role('tab', name='Brew').click()
        await pg.wait_for_selector('text=Brew a potion')
        for n in ['Eggs', 'Nuts', 'Olive oil']: await pg.get_by_role('button', name=n).click()
        await pg.get_by_role('button', name='Start brewing').click()
        await pg.wait_for_selector('.cauldron'); await shot('06-brew-stir')
        for _ in range(12): await pg.get_by_role('button', name='Stir (tap)').click()
        await pg.wait_for_selector('.potion-card'); await pg.wait_for_timeout(800)
        ok('brew reveals a potion', await pg.locator('.potion-card h3').count() == 1)
        await shot('07-brew-result')
        await pg.goto(BASE + '#/nutrition?v=collection'); await pg.wait_for_selector('text=Collection:')
        await shot('08-collection')

        # My Health
        await pg.goto(BASE + '#/myhealth'); await pg.wait_for_selector('text=Save my body measurements')
        await pg.get_by_role('button', name='Allow and continue').click()
        await pg.goto(BASE + '#/myhealth?v=add'); await pg.wait_for_selector('text=Add entry')
        sel = pg.locator('select').first
        await sel.select_option('height'); await pg.locator('input[inputmode="decimal"]').fill('168')
        await pg.get_by_role('button', name='Save').click(); await pg.wait_for_url('**v=detail**')
        await pg.goto(BASE + '#/myhealth?v=add'); await pg.wait_for_selector('text=Add entry')
        await pg.locator('input[inputmode="decimal"]').fill('64,5')
        await pg.locator('input[type="date"]').fill('2026-11-20')
        await pg.get_by_role('button', name='Save').click(); await pg.wait_for_url('**v=detail**')
        await pg.goto(BASE + '#/myhealth?v=add'); await pg.wait_for_selector('text=Add entry')
        await pg.locator('input[inputmode="decimal"]').fill('64')
        await pg.get_by_role('button', name='Save').click(); await pg.wait_for_url('**v=detail**')
        await pg.goto(BASE + '#/myhealth?v=add'); await pg.wait_for_selector('text=Add entry')
        await pg.locator('select').first.select_option('body_fat_pct'); await pg.locator('input[inputmode="decimal"]').fill('25')
        await pg.get_by_role('button', name='Save').click(); await pg.wait_for_timeout(300)
        ok('composition without method shows an error', await pg.locator('text=Choose how this value was measured.').count() == 1)
        await pg.goto(BASE + '#/myhealth'); await pg.wait_for_selector('text=Latest values')
        ok('BMI shown with neutral note', await pg.locator('text=It is an indicator, not a health assessment.').count() >= 1)
        await shot('09-myhealth')
        await pg.goto(BASE + '#/myhealth?v=charts&type=weight'); await pg.wait_for_selector('svg[role="img"]')
        ok('weight chart renders', await pg.locator('svg[role="img"] circle').count() == 2)
        await shot('10-myhealth-chart')

        # Home card F9
        await pg.goto(BASE + '#/home'); await pg.wait_for_timeout(500)
        ok('home shows My Health card with weight', await pg.locator('text=Weight: 64 kg').count() == 1)
        await shot('11-home-filled')
        for route in ['home', 'wellness', 'garden', 'nutrition', 'care', 'myhealth', 'settings']:
            await pg.goto(BASE + '#/' + route); await pg.wait_for_timeout(500)
            body = await pg.locator('main').inner_text()
            ok(f'no stray "null"/"undefined" text on {route}', 'null' not in body.split() and 'undefined' not in body.split(), route)

        # Care: test mode (simulated figure)
        await pg.goto(BASE + '#/care'); await pg.wait_for_selector('text=Before you start')
        await shot('12-care-setup')
        await pg.check('#care-ack')
        await pg.get_by_role('button', name='Try test mode (no camera)').click()
        await pg.wait_for_selector('.stage canvas'); await pg.wait_for_timeout(4000)
        seen = set()
        for _ in range(40):
            seen.add((await pg.locator('.feedback').get_attribute('class')).split()[-1]); await pg.wait_for_timeout(250)
        await shot('13-care-live-test')
        ok('live feedback cycles through statuses in test mode', {'green', 'yellow'} <= seen or {'green', 'red'} <= seen, str(seen))
        await pg.get_by_role('button', name='Stop').click(); await pg.wait_for_selector('text=Session finished')
        await pg.get_by_role('button', name='Painful').click(); await pg.wait_for_timeout(200)
        ok('pain answer shows stop advice', await pg.locator('text=Please stop these exercises for now').count() == 1)
        await shot('14-care-summary')

        # Care: camera path
        await pg.goto(BASE + '#/settings'); await pg.wait_for_selector('text=Permissions')
        await shot('15-settings')
        await pg.goto(BASE + '#/care'); await pg.wait_for_selector('text=Before you start')
        await pg.get_by_role('button', name='Allow camera feedback').click(); await pg.wait_for_timeout(300)
        await pg.check('#care-ack')
        await pg.get_by_role('button', name='Start with camera').click()
        if WITH_MODEL:
            await pg.wait_for_selector('.stage canvas', timeout=15000)
            await pg.wait_for_timeout(9000)
            st = (await pg.locator('.feedback').get_attribute('class')).split()[-1]
            ok('camera + on-device model runs (fake camera has no person => unknown/grey)', st == 'unknown', st)
            await shot('16-care-camera')
            await pg.get_by_role('button', name='Stop').click(); await pg.wait_for_selector('text=Session finished')
        else:
            await pg.wait_for_selector('text=Pose model not installed')
            ok('missing model explained with instructions', True)
            await shot('16-care-model-missing')

        # Spanish
        await pg.goto(BASE + '#/settings'); await pg.wait_for_selector('text=Preferences')
        await pg.locator('select').first.select_option('es'); await pg.get_by_role('button', name='Save').first.click()
        await pg.wait_for_timeout(500); await pg.goto(BASE + '#/garden'); await pg.wait_for_timeout(500)
        ok('Spanish UI', await pg.locator('.tabbar >> text=Jardín').count() == 1)
        await shot('17-garden-es')

        # Erase all
        await pg.goto(BASE + '#/settings'); await pg.wait_for_selector('text=Preferencias')
        await pg.get_by_role('button', name='Eliminar todos mis datos').click()
        await pg.get_by_role('button', name='Eliminarlo todo').click()
        await pg.wait_for_selector('#ob-age', timeout=10000)
        ok('erase all returns to onboarding', True)
        await b.close()

    bad_errors = [e for e in errors if 'odml.pa.googleapis.com' not in e and 'Content Security Policy' not in e
                  and not (not WITH_MODEL and '404' in e)]  # without the model, the HEAD check for it 404s by design
    csp_hits = [e for e in errors if 'Content Security Policy' in e]
    ok('no console errors (excluding CSP blocks)', not bad_errors, json.dumps(bad_errors[:5]))
    ok('CSP blocks are only the MediaPipe metrics endpoint', all('odml.pa.googleapis.com' in e for e in csp_hits), json.dumps(csp_hits[:3]))
    ok('no request left the app origin', not external, json.dumps(external[:5]))
    print(f'\n{sum(r[1] for r in results)}/{len(results)} checks passed; CSP blocks seen: {len(csp_hits)}')

asyncio.run(main())

