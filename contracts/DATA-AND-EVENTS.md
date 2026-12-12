# Kyrosia contract: data model and events (Role 11)
Version 1.1.0 · 3 Dec 2026 (v0.2: shared model with the Argyria and Game Lab pages) · Source of truth in code: `src/core/contracts.mjs` (the app enforces it at runtime).

## 1. Storage
- Local-first. IndexedDB database `kyrosia`, one object store `records` keyed by `[collection, id]`. In-memory fallback when IndexedDB is unavailable; the app then shows a banner saying nothing will persist.
- **Not encrypted at rest** in the MVP (accepted default). This is disclosed in onboarding and in Settings > Privacy.
- Every stored object carries its own key in `id`.
- `DataService` API (`src/core/data.mjs`): `get(c,id)`, `put(c,id,obj)`, `delete(c,id)`, `list(c)`, `clearCollection(c)`, `eraseAll()`, `exportAll()`.
- Enforcement:
  - An unregistered collection throws an error.
  - A `put` to a class C collection without its consent throws `ConsentRequiredError`.
  - `delete` is always allowed, so withdrawing consent never blocks erasure.

## 2. Data classes
| Class | Meaning |
|---|---|
| A | App settings and preferences |
| B | Self-reported wellness data |
| C | Restricted health data; a specific consent is needed before any write |

## 3. Collections
| Collection | Class | Owner role | Consent needed to write | Key | Main fields |
|---|---|---|---|---|---|
| kyrosia.profile | A | 11 | (core) | "me" | displayName, unitSystem, lang, theme, glassMl (default 250), showHealthCard, ageConfirmed, onboardedAt |
| kyrosia.consents | A | 12 | — | consent id | granted, version, updatedAt, log[≤50] |
| kyrosia.dailycare.days | B | 11 | (core) | ISO date | waterMl, sleepHours (¼ h; night that ended on that date), steps (typed in), updatedAt |
| kyrosia.achievements | B | 11 | (core) | achievement id / "counters" | unlockedAt; counters {actions per care kind, garden {planted, blooms}, careDays (distinct days), lastCareDate, returnedAfterBreak} |
| kyrosia.garden.state | B | 04 | (core) | "garden" | plants[{id, species, drops, stage}], today {date, kinds[]}, totalDrops, seq |
| kyrosia.nutrition.meals | B | 03 | (core) | uuid | date, slot, ingredientIds[], custom[], note, createdAt |
| kyrosia.nutrition.brews | B | 03 | (core) | uuid | potionId, ingredients[3], date, createdAt |
| kyrosia.myhealth.measurements | C | 02 | health.measurements.store | uuid | as SPEC-chat02 §6 (canonical value + entered value, source, method, history[], deletedAt) |
| kyrosia.care.sessions | C | 10 | care.sessions.store | uuid | date, exerciseId, side, mode, reps, durationS, share {green, yellow, red, unknown in %}, feeling |
| kyrosia.inbox | B | 11 | (core) | random id | kind (relax / mind / move), source page, date. Written by Argyria pages, processed and deleted by the app |

DailyCare days also store `stepsSource`: `manual` (typed in) or `route-lab` (motion-sensor estimate, added only after the user confirms).

**Legacy browser storage** (Argyria and Game Lab pages, `localStorage`): Route Lab walks `routeLabSavedWalksV1` (location data; needs `route.tracks.store`), and game preferences and best scores (`zr-*`, `aether-*`, `billiards-*`). These are included in *Export all my data* and *Delete all my data* (`src/core/legacy-storage.mjs`).

"(core)" means the record is covered by the onboarding consent `core.local.storage`.

**Never stored:** camera frames, pose landmarks, motion-sensor readings or BMI. BMI is always derived when it is shown.

## 4. Events (typed, allow-listed fields)
Payloads may contain **only** the listed fields. Values of class C data never travel on the bus, and an extra field is rejected.

| Event | Fields | Emitted by | Listened to by |
|---|---|---|---|
| dailycare.updated | date, field (water/sleep/steps) | 11 DailyCare | 04 Garden, 11 achievements |
| achievement.unlocked | id | 11 | shell (toast) |
| consent.changed | id, granted | 12 | (available) |
| data.erased | scope | 12 Settings | (available) |
| myhealth.measurement.added / updated / deleted | id, type, date | 02 | (available; deliberately **not** Garden) |
| nutrition.meal.logged | id, date | 03 | 04, 11 |
| nutrition.brew.completed | id, potionId, date | 03 | 04, 11 |
| garden.plant.grew | plantId, stage | 04 | (available) |
| garden.seed.planted | plantId, species | 04 | (available) |
| care.session.completed | id, exerciseId, date | 10 (real camera sessions over 15 s only) | 04, 11 |
| activity.completed | kind, source, date | 11 (from the inbox) | 04, 11 |

## 5. Care actions (what feeds the Garden and achievements)
The care actions are: `water`, `sleep`, `steps`, `meal`, `brew`, `care_session`, plus from the Argyria modules `relax` (Relaxation Sanctuary, 30 s or more), `mind` (Crystal Focus, an attention hold of 10 s or more) and `move` (Rhythm of Motion 30 s or more; a saved Route Lab walk). The Extra games never report.

## 6. Shared model across pages
The Argyria and Game Lab pages are separate HTML pages. They join the shared model through `shared/kyrosia-gate.js`, loaded first on each page: it reads and writes the same consent records, and reports finished activities to `kyrosia.inbox`. The app turns inbox items into `activity.completed` events when it opens.

Each action is **logging** an activity, never reaching an amount. Body measurements are excluded by design.
