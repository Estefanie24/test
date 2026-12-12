# Decisions log (Kyrosia v0.1.0 build, 3 Dec 2026)
"User" means the user confirmed it. "Module" means decided inside a module's scope; it is recorded and reversible. "ASK" means it needs the user's decision before release; a safe default is applied meanwhile.

| ID | Decision | Who | Reason / effect |
|---|---|---|---|
| D-001 | "VCR" is replaced by **AR**; an AR addendum was added to the proposal | User | docs/PROPOSAL-ADDENDUM-AR.md |
| D-002 | Argyria may be reused: the user owns it | User | Nothing from Argyria was copied into v0.1. Stock-looking files inside Argyria (`images (16).jpg`, `generative-ai-content-…-free-photo.jpg`, the music files) still need their origin checked before any reuse. |
| D-003 | MVP is plain ES modules with no framework and no build step | Module (01) | See contracts/MODULE-TEMPLATE-AND-ART-KIT.md. The web-or-native choice (PWA vs Expo/RN) stays open. |
| D-004 | Modules expose `render`, `init` and `homeCard`. Home composes the cards and never imports a module. | Module (01) | Isolation rule |
| D-005 | Contracts are enforced in code (DataService consent guard, event field allow-list) | Module (11/12) | Prevents silent drift |
| D-006 | Care actions feeding Garden and achievements: water, sleep, steps, meal, brew, care session. **Body measurements excluded.** Each counts once per day. | Module (04/11) | No-punishment and no-body-outcome rules |
| D-007 | Achievements: 12, cumulative only. "Care days" are distinct days, not streaks. "Welcome back" celebrates a return. | Module (11) | MVP = achievements only |
| D-008 | Garden: 4 species × 5 stages. No decay code exists. Drops are kept when no plant is growing. | Module (04) | The garden-vitality zip was not provided, so the garden was designed fresh. Please send it if it holds rules I should match. |
| D-009 | Nutrition journal has no calories, scores or food labels. Brewing never fails and has no timer. | Module (03) | Neutral wording |
| D-010 | **Potion display names are neutral** (e.g. "Crystal Spring Flask", not "Electrolyte Hydration Flask") | ASK (clinical claims) | Functional names imply health claims. The original names are kept only in the file names. |
| D-011 | Rehab: 3 general-wellness exercises with **draft thresholds** (side arm raise, mini squat, standing march) | ASK (clinical) | Must be reviewed by a professional; a banner in the app says so |
| D-012 | Feedback semantics: green = within guide; yellow = adjust; red = ease off or stop; grey = cannot see you (never red). Red shows at once; other colours need 3 stable frames. A rep with a red frame is not counted and nothing is subtracted. | Module (10) | Safety first, no punishment |
| D-013 | Pose engine: MediaPipe Pose Landmarker lite, on the device, served from the app's own origin | Module (10) | Free, Apache-2.0. The model file is fetched once by the installer from Google's official URL (tools/fetch-pose-model.*). It is not bundled, because the only redistributed copies found were in unverified npm packages. |
| D-014 | **MediaPipe's built-in usage-metrics upload to Google is blocked by CSP** (`connect-src 'self'`) | ASK (privacy, third-party) | Keeps the "no telemetry" rule. Verified: 2 blocked attempts, 0 external requests. The alternative is to allow it with a consent, which I do not recommend. |
| D-015 | Test mode (simulated figure) is clearly labelled, stores nothing and earns no garden credit | Module (10) | Lets anyone try the feedback UI without a camera or model |
| D-016 | Care session summary is stored only with `care.sessions.store`. Video only in memory until saved or shared under separate consents. Cloud is not available. | Module (10/12) | Confirmed video rules |
| D-017 | Steps are typed in (no sensor) in the MVP | Module (11) | Safest; avoids sensor permissions |
| D-018 | Spanish translation written by me | Module (01) | Needs native review |
| D-019 | Checkerboard backgrounds were removed from images by script. Longevity Elixir failed and uses a code-drawn placeholder. The motion-brewing sprite sheets were replaced by a CSS vortex. | Module (01) | docs/ART-INVENTORY.md |
| D-020 | Phone testing needs HTTPS for the camera | ASK (third-party/hosting) | Free options: (a) Android over USB with `chrome://inspect` port-forwarding to localhost, with no third party; (b) GitHub Pages (free, third-party; needed for iOS). |
| D-021 | **Kyrosia contains Argyria and Game Lab.** Final name Kyrosia. Argyria modules kept as their own pages, Game Lab games too | User | Original Argyria repository untouched |
| D-022 | Sections: health/wellness (tabs), **Extra games** (Aether Cauldron, 3D Billiards Lab, Zone Runner), Motion Lab under Profile & Settings, Route Lab as exercise tracking | User | Extra games do not feed the Garden |
| D-023 | **Shared model (priority):** one consent store and one data store for every page. Argyria pages report finished activities (relax, mind, move) to an inbox; the app turns them into Garden drops and achievements | User priority; design: Module (11/12) | `shared/kyrosia-gate.js`, `kyrosia.inbox` |
| D-024 | **iPhone first:** motion permission asked by Kyrosia, then iOS `requestPermission` inside the same tap; no WebXR dependency; no vibration on iOS | User priority | Tested in Chrome only so far; iPhone test at the end |
| D-025 | New consents: `motion.sensors` (one for all pages, replaces `nutrition.motion.sensors`), `location.use` (C), `route.tracks.store` (C) | Accepted proposals | |
| D-026 | Route Lab "Add steps to today": user confirms; DailyCare stores `stepsSource = route-lab` | Accepted proposal | |
| D-027 | Aether Cauldron loss text softened ("The brew fizzles…"), gameplay unchanged; Billiards "Mercedes-style" → "vintage car"; eyeball theme kept | User | |
| D-028 | All external loads removed (Google Fonts → system fonts, Leaflet vendored). Only OpenStreetMap tiles allowed, with attribution | User (OSM) | Every page has a CSP; Route Lab keeps a Referer for the OSM tile policy |
| D-029 | Removed: duplicate pages `index (1)…(6).html`, `games.html`, Argyria's old home/wellness journal (replaced by Kyrosia), mp4 copies of the music, 2 doubtful images, Zone Runner's own manifest/service worker | Module (01), user-approved list | Argyria mood check-in not ported yet (open item) |
| D-030 | Argyria images converted to WebP 1920 px (33.7 → 4.5 MB); service worker precaches only the 1.1 MB app shell, the rest is cached on first use (low-end phones) | Module (01) | |
| D-031 | **Base language English.** Default UI language is English regardless of the phone's language; Spanish is offered with what is already translated, and only texts the user asks for get translated; missing Spanish falls back to English | User | Spanish draft still needs native review |
| D-032 | **Traditional Chinese (Taiwan) `zh-TW` added** as a selectable language. Translated: navigation, onboarding, privacy, every permission (app and permission dialogs on the Argyria/Game Lab pages), settings. Everything else falls back to English until the user says what to translate | User (language); scope: Module (01) | Draft, needs a native Taiwanese reviewer |
