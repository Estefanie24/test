# PROJECT-STATE: Kyrosia
Updated: 12 Dec 2026 · Build: **v0.3.0** (class project) · Work package: WP-03 "Changes from the web and phone tests"
Repository: github.com/Estefanie24/Kyrosia (the user uploads by web, see docs/GITHUB-UPLOAD.md) · Test phones: Samsung Galaxy A56 (main), low-end Androids, borrowed iPhone at the end, cardboard viewer test in about 1 week.

Evidence ladder: generated → installed → executed → tested → verified on a physical device → approved for release.

## 1. Decisions made
**Confirmed by the user (all chats):**
- Palette and style. Gemini images and music by the author. No payment.
- Rehab: live green/yellow/red feedback; therapy timer with both modes (count-up and count-down); optional recording with consent.
- Garden no-punishment rules.
- Final app name **Kyrosia**, containing Argyria and Game Lab. Use for the class only.
- **AR replaces "VCR".** GVHMR runs on Google Colab, with SMPL / SMPL-X registration done by the user.
- **Two-level replay:** on-device MediaPipe 3D immediately; GVHMR result imported later.
- **Games:**
  - VR-only: Hypertension Drug Lab
  - GVHMR-only: Echo Dance (sports, stretching and dance sections)
  - Rehab Lab with VR replay
  - BP Coach and Label Detective
  - Breath Sky 360 as an upgrade of Relaxation Sanctuary
  - AR exercise poster for Session 9
- **Sections:**
  - Extra games: Aether Cauldron, 3D Billiards Lab, Zone Runner
  - Motion Lab in Settings
  - Route Lab as exercise tracking with OpenStreetMap
- **Game details:** Billiards eyeball theme kept; Aether loss text softened.
- **Accepted proposals:** shared motion calibration, GPS and walk permissions, Route Lab steps to DailyCare.
- **Hypertension Drug Lab content:**
  - Case 2 advice: "Replace the grapefruit. Use a source of vitamin C that does not interact, or a different nutrient compound."
  - Lumi's weight is always visible; the green/yellow/red glow appears only with the sniff check.
  - 3 verdicts; Beneficial is a bonus note. Solved = Safe, or Monitor plus a monitoring plan.
  - Total count, no streak. No doses. Names kept.
  - Verda's catchphrases: "Okay, okay, drug first." and "Okay, okay, one thing at a time."
  - Case 3 rule narrowed. Case 3 and Case 4 wording change only with a reference (references found, see chat).
- **Priority: the shared model and the iPhone.**
- **Base language English from now on** (D-031); the user says what to translate. Languages: English (base), Spanish (draft, most of the app), **Traditional Chinese (Taiwan)** (draft: navigation, onboarding, privacy, all permissions, settings) (D-032).
- **Decisions D-001 to D-030:** see docs/DECISIONS.md.

## 2. Assumptions (correct me if wrong)
- A1: "Shared model" = one data and consent model for all pages (implemented). If it meant a shared 3D model or motion across Rehab, VR and AR, that is planned for Stages 2–5 anyway.
- A2: The Argyria mood check-in and breathing from its old home page are not ported yet. Relaxation Sanctuary still has breathing.
- A3: Drug Lab and Label Detective use provisional content until the reference database and the f001–f003 panels arrive.

## 3. Status per module
| Module | Status | Evidence |
|---|---|---|
| Shell, design, i18n (EN + ES draft), PWA, Credits, Extra games page | Testing | 47 unit tests, 21 + 30 browser checks (Chrome, 390×844). Not yet on a phone |
| Shared model (consent gate, inbox, legacy storage export/erase) | Testing | Browser-tested end to end (GPS → walk → steps → Garden) |
| My Health · Nutrition core · Garden · DailyCare | Testing | As v0.1, plus new care kinds |
| Care rehab slice (v0.1) | Testing | Unchanged; Stage 2 will extend it into Rehab Lab |
| Argyria: Relaxation, Crystal Focus, Rhythm, Route Lab, Nutrition Quest Explorer, Motion Lab | Awaiting integration → Testing | Pages load with no errors; permission gate verified |
| Game Lab: Aether Cauldron, 3D Billiards Lab, Zone Runner | Testing | Load with no errors (software 3D in a headless browser) |
| Rehab Lab (timer modes, VR replay, cardboard) | Not started (Stage 2) | — |
| Drug Lab VR, BP Coach, Label Detective, Breath Sky 360 | Planning (Stage 3) | Content and prompts written |
| Session 8 model-viewer, Session 9 AR poster | Planning (Stage 4) | — |
| GVHMR Colab, Echo Dance | Planning (Stage 5) | SMPL registration done |
| Evaluation (accuracy, SUS, latency), report, demo | Not started (Stage 6) | — |

Nothing is Approved or Completed; only the user can set those.

## 4. Open items
1. ✅ v0.2.2 uploaded to the TEST repository github.com/Estefanie24/test on 12 Dec (164 files, identical to the release, 50/50 tests pass on the repo). Site: https://estefanie24.github.io/test/ (once Pages is enabled). Still to do: upload to the main Kyrosia repository (2 batches) and enable Pages; run the v0.2 section of the device checklist on the Galaxy A56.
2. Generate the **P1 images** (prompts 1–5 in docs/GEMINI-PROMPTS.md) for Stage 2.
3. Tell me which further parts to translate into Spanish or Traditional Chinese; a native reviewer for each language.
4. Later: the reference database and the f001–f003 panels; C6 (verdict tables); C10 (Case 2 profile and Verda line).
5. Record the Rehab Lab and Echo Dance reference movements (a recording guide comes with Stage 2/5).
6. Professional review of the rehab thresholds and the Drug Lab content (class use only, disclaimers in place).

## v0.2.1–v0.2.2 changes
- English is the default language (D-031); Traditional Chinese (Taiwan) added (D-032).
- **Fixed:** a stray "null" text appeared under the steps in Today's care and on the Care start screen (present since v0.1/v0.2.0). A browser check now looks for "null" or "undefined" on every main screen.
- **Fixed during this work:** a syntax error briefly introduced in shared/kyrosia-gate.js. A test now checks the syntax of the classic scripts.
- **Tests:** 50 unit and link tests, 28 app checks, 30 integration checks.

## Session 10 (10 Dec 2026): Final 3D Playground (phone, AR, VR)
- **The class asks for:**
  - a downloaded model, compressed (gltf-transform: Draco + WebP, under 5 MB) and credited
  - three.js 0.160 with cannon-es physics and a nipplejs joystick
  - a phone mode (third person, jump, throw)
  - WebXR AR on Android (objects on the real floor)
  - WebXR VR with Quest controllers: walk, snap turn 30°, trigger throws, A jumps, grip grabs and throws with hand velocity
  - a goal with score and reset
  - deploying over HTTPS
- **Proposal (not yet confirmed): "Aether Alchemy Playground"**, the 3D expansion of Aether Cauldron.
  - The user's own 4 models: potion (grabbable, on a pedestal), poison bottle (10 copies as "pins" to knock over), fantasy weapon (wall rack; in VR, grab it to knock the bottles; never used against characters), treasure chest (opens as the reward).
  - Mission 1: knock over the 10 poison bottles. Mission 2: throw 3 potions into the cauldron. Then the chest opens.
  - The score only goes up; no timer; Reset.
  - For the integration: gyroscope/cardboard VR for iPhone, libraries hosted inside the app, a new consent for the AR camera, credits.
  - Default section: Extra games (no Garden credit), or a seated upper-limb mode in Wellness (user to choose).
- **A shared 3D engine is proposed** (three.js + cannon-es + WebXR + gyroscope fallback), reused by the Playground, the Rehab Lab VR replay, Echo Dance and the Drug Lab glade.
- **Waiting on the user:**
  - the 4 model files, with the author and licence of each (or say they are her own)
  - the weapon type
  - Extra games or Wellness
  - whether she builds it in class with Antigravity, or I build it
  - whether a Meta Quest is available

## Aether Alchemy Playground: evaluation (11 Dec 2026)
- **Received:** the user's version (index.html + 15 Draco/WebP models, about 7 MB). Tested in Chrome with locally hosted copies of three 0.160.1, cannon-es 0.20.0 and nipplejs 0.10.2: it loads, starts with no script errors, and makes no external requests. The HUD, missions, power thermometer, lives and credits all work.
- **Decision (user): do NOT unify with Aether Cauldron for now.** The Playground stays a separate project; the user is still improving it.
- **To fix if it is integrated later:**
  - the `aether-best` storage key collides with Aether Cauldron's (rename it to `alchemy-*`)
  - PixelLabs models (poison, weapon) have no licence written
  - the chest is CC BY-NC and the blue potion CC BY-SA
  - about 7 MB of models against the class's 5 MB target
  - lives and game over vs the softened tone of the classic game
  - jsDelivr libraries (host them in the app)
  - a camera consent for AR
  - performance on low-end phones
  - gyroscope VR for iPhone

## v0.3.0: changes from the web and phone tests (12 Dec 2026)
- The full list, with what is done and what is waiting, is in **docs/CHANGE-LIST.md** (also in the project as claude/CHANGE-LIST.md).
- **Done (tested in a browser, not yet on a phone):** achievement icons fixed and 16 more achievements; Wellness earlier days; Journal portions per food, 21 more foods, new note; food notes with each potion; Care note, start hint and exercise icons; Credits author Estefanie Piedrasanta; Nutrition Quest without the gyroscope step and with 30 trivia questions; Rhythm of Motion pause/resume and computer controls; Crystal Focus sounds in the Pulse card; Relaxation more sparkles and 5 new sounds; Route Lab button in the menu; computer controls for Aether Cauldron and 3D Billiards Lab; permission dialogs one at a time.
- **Tests:** unit and link 53/53, app 28/28, integration 30/30 (headless Chrome, phone size); screenshots checked.
- **Waiting on the user:** decisions D1 (Brew redesign), D2 (collection: potions or trophies), D3 (Share button), D4 (Sugary Donut), D5 (empty garden), D7 (background themes); Rhythm more levels; the pose model file for the Care camera; phone tests of Motion Lab and Route Lab; Gemini food images (prompts 27–47).
- **New docs:** docs/NUTRITION-SOURCES.md; decisions D-033 to D-038.
- **Art received (12 Dec):** P1 #5 VR replay room. Saved as assets/art/vr/replay-studio-pano.webp (Gemini mark removed, 1456×720, 103 KB). Matches the prompt (conservatory, teal ring, crystal lights) and the left/right edges match in colour, but it is a wide perspective view, not a true 360° equirectangular image, and it is below the 2048×1024 asked. Plan (as the prompt said): build the room in 3D code and use this image as a distant backdrop around it. Still missing from P1: #1–#4 (exercise cards, AR poster).

## 5. Risks
- **iPhone not tested yet:** motion permission order and the WebM vs MP4 recording format. Mitigation: designed for iOS, test at the end.
- **Low-end phones:** the 3D games and pose detection may be slow. Mitigation: a quality setting is planned in Stage 2.
- **OpenStreetMap:** the tile policy forbids heavy use; class demo use is fine.
- **Legacy pages:** they still use their own visual styles. Route Lab's "✦ Kyrosia" button slightly covers the GPS status pill; to be polished.
- **Clinical content** is a draft (class use only).
- **Self-review only:** the device tests are the real check.

## 6. Next action
- **Me:** after the user's answers on D1–D7: the waiting items of docs/CHANGE-LIST.md; then Stage 2: Rehab Lab
  - both timer modes
  - VR replay with gyroscope and cardboard split-screen, using on-device 3D pose
  - slow motion and comparison with a reference
  - quality setting for low-end phones
  - recording guide
  - ready before the cardboard test
- **User:** upload v0.3.0 to the test repository and recheck on the A56 (plus Motion Lab and Route Lab); add the pose model file; answer D1–D7; generate the P1 and food images.

## Files changed in this package (v0.1 → v0.2)
- **New:**
  - shared/kyrosia-gate.js
  - src/core/legacy-storage.mjs
  - src/modules/extras/ui.mjs, src/modules/credits/ui.mjs
  - tests/links.test.mjs, tests/e2e/integration.py
  - tools/patch-legacy.py, tools/decheck*.py
  - docs/GEMINI-PROMPTS.md, docs/CREDITS.md, docs/GITHUB-UPLOAD.md
  - the 9 Argyria/Game Lab page folders
  - three.min.js, vendor/leaflet/
  - assets/argyria/ (WebP images and music), assets/gamelab/
- **Changed:**
  - src/app.mjs
  - src/core/contracts.mjs, src/core/dailycare.mjs
  - src/modules/wellness, garden, nutrition and settings ui
  - src/i18n/en.mjs, es.mjs
  - tools/build-sw.mjs, sw.js
  - tests/core.test.mjs
  - README.md, contracts/*.md, docs/DECISIONS.md, THIRD-PARTY.md, DEVICE-TEST-CHECKLIST.md
- **Removed:** Argyria duplicates and doubtful files (D-029). The original Argyria repository is untouched.
