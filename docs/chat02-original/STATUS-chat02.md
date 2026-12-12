# STATUS-chat02
Status: **In development** - Version 0.1.0 - 14 Nov 2026

## Features
| Feature | Logic/core | Screens | Evidence level |
|---|---|---|---|
| F1 Height and weight with history | done | pending | **feature tested** (automated, Node 22, in-memory adapter) |
| F2 Body composition with date, source, method | done | pending | feature tested (automated) |
| F3 BMI with history | done | pending | feature tested (automated) |
| F3 Progress charts | SVG chart done | pending | feature tested (string output only; not rendered in a browser) |
| F4 Entry, edit, correction | done (revision history) | pending | feature tested (automated) |
| F5 Historical records | done | pending | feature tested (automated) |
| F6 Source identification | done (data + i18n keys) | pending | feature tested (automated) |
| F7 Optional export JSON/CSV | done (strings) | pending (download UI) | feature tested (automated); not opened in a real spreadsheet |
| F8 Metric and imperial | done | pending | feature tested (automated) |
| F9 Home summary card | not started | pending | code not written |

No UI exists yet. Nothing has been run in a browser or on a physical device.

## Tests
16 automated tests, 16 pass (`node --test test/core.test.mjs`), including privacy scan (no console, network or storage calls in `src`) and i18n key completeness. Not yet done: UI tests, accessibility audit, physical device, performance with large histories.

## Known limitations
- Repository runs on an in-memory adapter only; real persistence arrives with Chat 11's DataService.
- Chart is untested visually (axis label collisions at narrow widths unverified).
- No Spanish strings yet (first translation).
- Consent check not wired (Chat 12 contract pending).
- BMI age gate depends on Profile supplying `ageYears`; unknown age is treated as adult.

## Dependencies and integration
Chat 01: module template, tokens, manifest schema - **awaiting**. Chat 11: DataService, event catalogue, Home card slot, Profile (`unitSystem`, age) - **awaiting**. Chat 12: consent catalogue, ConsentService, privacy copy - **awaiting**. Integration status: Not started.

## Assumptions
A1 DataService is async with get/put/delete/list by collection. A2 Profile supplies `unitSystem` and optionally `ageYears`. A3 Consent hook shape unknown; development builds allow. A4 Framework unknown. A5 Event names `myhealth.measurement.added|updated|deleted`. A6 No BMI categories (DR-02-005).

## Items for Chat 01 / 11 / 12 / user
- Chat 01: asset request for one empty-state illustration (light + dark) is **not yet sent**; chart colour tokens `--kyrosia-chart-line|grid|text` need mapping to real tokens.
- Chat 11: register collection `kyrosia.myhealth.measurements` (class C) and events (see handoff).
- Chat 12: confirm consent text for class C, deletion semantics (`purge`), privacy copy wording on unencrypted browser storage.

## Next action
1. Build S1 to S5 and the Home card as soon as the module template arrives.
2. Add `es.json`.
3. Wire DataService and consent when handoffs arrive.
