# Kyrosia v0.2.0: Kyrosia + Argyria + Game Lab (class project build)
*Your health journey, your world, your evolution.*

Kyrosia is a local-first installable web app (PWA). It has five tabs (Home, Wellness, Nutrition, Garden, Care) and an avatar menu (My Health, Profile & Settings).
- No account, no server, no payment, no telemetry.
- Data stays in the browser on the device and is **not encrypted at rest** in this version.
- It is a general wellness app, not a medical device. Safety, consent and exercise content are **drafts for professional review**.

## New in v0.3.0 (from the user's computer and phone tests, 12 Dec 2026)
- **Fixed:** achievement icons covering the text (Garden); duplicate disclaimer after brewing; brewed potions now first in the collection; Route Lab return button moved into its menu (it covered the GPS status); Nutrition Quest cleaned (no "[cite]" markers, no old branding, no coordinates on screen, return button no longer over the card).
- **Wellness:** log earlier days (up to 60 days back). Subtitle updated.
- **Nutrition:** portion per food with 11 units; 21 more foods in groups; food notes with each potion (draft, see docs/NUTRITION-SOURCES.md); new note "No calories, no scores. Just a record for you or if you want to share with a professional".
- **Care:** the same note under Recent sessions; a hint to tick "I have read this"; a different icon for each exercise.
- **Garden:** 16 more achievements (28 in total, still no streaks); unlocked ones first.
- **Credits:** author Estefanie Piedrasanta.
- **Argyria pages:** Nutrition Quest without the gyroscope step and with 30 trivia questions; Rhythm of Motion pause/resume (and mouse or arrow keys on a computer); Crystal Focus sounds inside the Pulse card; Relaxation Sanctuary 5 new synthesized sounds and more sparkles (also a trail while dragging).
- **Extra games on a computer:** Aether Cauldron and 3D Billiards Lab show computer controls and accept more keys.
- **Shared model:** permission dialogs one at a time; "Not now" is not asked again straight away.
- Page changes are in `tools/patch-legacy-v03.py` (run after `tools/patch-legacy.py`).
- **Still needed for the Care camera:** the pose model file (see "Run on a phone").

## New in v0.2.0
- **Argyria modules inside Kyrosia:** Relaxation Sanctuary, Crystal Focus, Rhythm of Motion, Route Lab (Wellness tab); Nutrition Quest Explorer (Nutrition tab); Motion Lab (Profile & Settings).
- **Extra games:** Aether Cauldron, 3D Billiards Lab, Zone Runner (from Home → Extra games).
- **Shared model:** one permission store and one data store for every page (`shared/kyrosia-gate.js`). Finished Argyria activities grow the Garden and count for achievements. Route Lab steps can be added to today's DailyCare.
- New permissions: motion sensors (one for all), location (GPS), save walks.
- No external loads except OpenStreetMap map tiles. Credits page. Light first install (1.1 MB).
- See `docs/GITHUB-UPLOAD.md` to publish, and `docs/GEMINI-PROMPTS.md` for the missing images.

## What was in v0.1
| Area | State |
|---|---|
| Shell, design tokens, i18n (English plus a draft Spanish translation), PWA, onboarding (18+, local-storage consent) | Built, browser-tested |
| Shared data (IndexedDB DataService), typed events, DailyCare (water ml, sleep h, steps), achievements | Built, unit- and browser-tested |
| Consent catalogue and service (11 consents; 3 separate video consents per module; cloud unavailable) | Built, tested |
| Vitality Garden (no-punishment, no decay, actions not outcomes) | Built, tested |
| My Health (chat02 core v0.1 plus screens: overview, add/edit, history, detail with revisions, charts, export, Home card) | Built, tested |
| Nutrition Quest core (meal journal, brewing with tap or motion, collection) | Built, tested. Cooking video is **not built**; its consents are listed as unavailable. |
| Care rehab slice (general wellness: 3 draft exercises, live on-device green/yellow/red feedback with AR skeleton overlay, reps, optional recording with save/share consents) | Built. Camera pipeline executed in Chrome with a fake camera. **Not yet verified on a physical device or with a real person.** |
| Wellness Phase 2 modules (Motion Lab, Rhythm, Route Lab, Crystal Focus, Relaxation) | Shown as "Coming in Phase 2" |

## Run on a computer
```sh
# 1. once: fetch the on-device pose model (official Google URL) into vendor/mediapipe/
sh tools/fetch-pose-model.sh                                       # Mac/Linux
powershell -ExecutionPolicy Bypass -File tools\fetch-pose-model.ps1 # Windows
# 2. serve the folder (any static server works)
python3 -m http.server 8080     # or: python -m http.server 8080 (Windows)
# 3. open http://localhost:8080/
```
Opening `index.html` straight from disk (`file://`) does **not** work, because ES modules, the camera and the service worker need http(s).

## Run on a phone (the camera needs https or localhost)
- **Android, free, no third party:**
  1. Connect the phone by USB and turn on USB debugging.
  2. On the computer, open Chrome at `chrome://inspect` → *Port forwarding* → `8080` → `localhost:8080`.
  3. On the phone, open `http://localhost:8080/`.
- **iPhone (or Android without USB):** the app needs an https address. GitHub Pages is free, but it is a third-party host, so it needs your OK first. Once approved:
  1. Push this folder to a repository.
  2. Go to *Settings → Pages → Deploy from branch*.
  3. Open `https://<user>.github.io/<repo>/`.

## Test
```sh
node --test tests/*.test.mjs                 # 47 unit + link-integrity tests (Node 22)
python3 tests/e2e/smoke.py http://localhost:8080/ [--with-model]   # 21 browser checks (app)
python3 tests/e2e/integration.py http://localhost:8080/            # 30 browser checks (Argyria + Game Lab + shared model)
```
After changing any file, regenerate the offline cache list with `node tools/build-sw.mjs`.

## Folder map
```
index.html, manifest.webmanifest, sw.js (generated)
src/app.mjs                shell: boot, routing, tabs, avatar menu
src/core/                  contracts, DataService, EventBus, ConsentService, DailyCare, achievements, i18n, UI kit, code-drawn art
src/modules/<module>/      home, wellness, nutrition, garden, care, myhealth (core/ = chat02 v0.1), settings
src/i18n/                  en (source) + es (draft)
assets/art/                cleaned Gemini images (internal prototype use only)
vendor/mediapipe/          MediaPipe Tasks Vision runtime (Apache-2.0); the model goes here
contracts/                 data & events, consent catalogue, module template & art kit
docs/                      decisions, AR addendum, third-party, art inventory, device checklist, chat02 originals
tests/                     unit tests + browser smoke test
tools/                     model fetch, service-worker builder, image clean-up scripts
```
