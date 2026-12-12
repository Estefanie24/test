# Kyrosia: change list from the web and phone tests
Updated: 12 Dec 2026 · Build **v0.3.0** · Source: the user's computer-browser and Galaxy A56 tests, plus my observations.

Labels: **[U]** asked by the user · **[O]** my observation · **[D]** needs a decision from the user.
Status: **Done (v0.3.0)** = implemented and tested in a browser (unit 53/53, app 28/28, integration 30/30), **not yet verified on a phone** · **Waiting** = needs a decision or an input · **Open** = not started.

## Phone check (Galaxy A56, 12 Dec 2026)
| # | What | Result |
|---|---|---|
| P1 | Rhythm of Motion | Works on the phone. Pause/resume added in v0.3.0 |
| P2 | Route Lab return button | Covered the GPS status: moved into the menu (v0.3.0) |
| P3 | Care camera | Does not work: the pose model file `vendor/mediapipe/pose_landmarker_lite.task` is not in the repository. **Waiting** (see "Inputs needed") |
| P4 | Garden achievement icons | Overlapped: fixed (v0.3.0) |
| P5 | Nutrition Quest gyroscope step | Removed (v0.3.0) |
| P6 | Wellness "Last 7 days" | Updates correctly: no change needed |
| P7 | Brew: stir by moving the phone | Works |
| P8 | Motion Lab | **Pending test** [U] |
| P9 | Route Lab full test (GPS tracking, steps, saving a walk, "Add steps to today") | **Pending test** [U] |

## Done in v0.3.0
| Section | Change |
|---|---|
| Garden | Achievement icons no longer cover the text [U]; 16 more achievements, 28 in total [U]; unlocked first; "n of 28" counter |
| Wellness | Log earlier days, up to 60 days back [U]; subtitle no longer says "coming soon" [O] |
| Nutrition Journal | New note: "No calories, no scores. Just a record for you or if you want to share with a professional" [U]; portion per food with cup, tbsp, tsp, g, ml, oz, piece, slice, handful, glass, serving [U]; 21 more foods, in groups [U] (placeholders until the Gemini images) |
| Brew result | Food note for each chosen food, e.g. "Carrots are high in vitamin A (as beta-carotene)." [U]; disclaimer shown once and reworded [O] |
| Collection | Brewed potions shown first [O] |
| Care | Note "Just a record for you or if you want to share with a professional" [U]; hint to tick "I have read this" [O]; a different icon per exercise [O] |
| Credits | Author: Estefanie Piedrasanta [U] |
| Nutrition Quest | Gyroscope step removed [U]; 30 trivia questions, 3 at random per quest, source shown [U]; "[cite]" markers and old branding removed [O]; no coordinates on screen [O]; return button no longer over the card [O] |
| Rhythm of Motion | Pause and resume [U]; on a computer, mouse and arrow keys move the light; Space pauses; old branding removed; the "move" care drop now works (it was wired to an unused file) |
| Crystal Focus | Cosmic Sound and Wind Chimes moved into the Pulse card, so the sound can be chosen while holding the orb [U]; Chime tab removed |
| Relaxation Sanctuary | More sparkles on tap, in the palette colours, plus a trail while dragging [U]; 5 new synthesized sounds: Deep Calm Noise, Forest Stream, Soft Wind, Warm Pad, Distant Chimes [U] |
| Route Lab | Return button moved into the menu; empty band above the menu removed [U][O] |
| Aether Cauldron, 3D Billiards Lab | Computer controls shown and extended [U]: Aether arrows or A/D tilt, Space ignite/shield, S stir, F spell, L level; Billiards mouse or arrows to aim, hold Space to strike, V view, R new rack |
| Shared model | Permission dialogs one at a time; "Not now" not asked again straight away [O] |

## Waiting: decisions from the user
- **D1 Brew redesign** [U]: combine foods to cover protein, carbohydrate, fat and micronutrients for a balanced meal. To decide: the rule for "balanced", and what happens to the potions. (The food data already has the nutrient tags, so this is quick once decided.)
- **D2 Collection** [U]: expand beyond 12; potions only, or potions and trophies? Needs new Gemini prompts.
- **D3 Share button** [U] in the sections that mention a professional: what is shared, format (PDF/CSV), how (phone share menu or download, no upload), and probably a new consent.
- **D4 Nutrition Quest** [O]: keep or change "Sugary Donut / Sugar" and its minus points, and "optimal ingredients".
- **D5 Garden** [O]: the garden looks empty at the start; adjust or not.
- **D7 Background themes** [U]: where (whole app or certain pages) and how many.
- **Rhythm of Motion** [U]: more levels or improvements (pending, as the user said).

## Inputs needed from the user
- **Care camera:** add the official model file to the repository at `vendor/mediapipe/pose_landmarker_lite.task` (download it on a computer with `tools/fetch-pose-model.ps1` or `.sh`), or tell me to include it in the next package.
- Gemini images: 21 foods (prompts 27–47), potions/trophies (after D2), the Longevity elixir, P1 exercise cards.
- Optional: your own relaxation music files (the 5 new sounds are synthesized on the device).
- The nutrition reference database, and a professional review of the food notes and trivia (docs/NUTRITION-SOURCES.md).
- Phone tests P8 and P9, and a recheck of the v0.3.0 changes on the A56.

## Translations
Base language is English. Changed texts (Nutrition note, collectible disclaimer, Wellness subtitle) and all new texts show in English in Spanish and Chinese until you send the translations.
