# HANDOFF-chat02-0.1
From: Chat 02 (Personal Health Profile) - 14 Nov 2026 - Status: In development - Evidence: feature tested (automated, core only)
For: Chat 11 (must read), Chat 01, Chat 12, Chat 13.

## 1. Chat 11: collection to register
Name `kyrosia.myhealth.measurements` - class C (restricted health data) - owner Chat 02.
Fields: id, type, value, unit, date, source, method, name, note, enteredValue, enteredUnit, createdAt, updatedAt, rev, history[], deletedAt. Full table and enums in SPEC-chat02 section 6.
Adapter I assumed (tell me if different): `async get(collection, id)`, `put(collection, id, obj)`, `delete(collection, id)`, `list(collection)`.
Needed from you: `unitSystem` (metric/imperial) and, if available, `ageYears` for the under-18 BMI gate; a Home summary card slot; an event bus.
Events I will publish (new, please add to the catalogue): `myhealth.measurement.added`, `.updated`, `.deleted`; payload `{id, type, date}` only, never the value.
Please send: your `DataService` contract, event catalogue and Home card format.

## 2. Chat 12: please confirm
- Consent required before first save of class C data; module will call a consent hook (shape unknown).
- Deletion: `purge(id)` and `purgeAll()` exist for hard deletion; normal delete is soft.
- Copy needed: privacy text on unencrypted browser storage; the standing note "BMI is an indicator, not a health assessment" (`bmi.note`) and "Not clinically verified" (`verification.notClinicallyVerified`) are my proposals in `en.json` and are **safety wording awaiting your/user approval** (A9).

## 3. Chat 01: please provide
Module template and manifest schema; mapping for chart CSS variables (`--kyrosia-chart-line`, `--kyrosia-chart-grid`, `--kyrosia-chart-text`; fallbacks are Midnight Navy and a warm grey); a card/list/form kit. Asset request will follow: one empty-state illustration (light and dark) for My Health overview. Everything else is code-drawn.

## 4. Public API (src/index.mjs, ES modules, no dependencies)
- Units: `toCanonical`, `fromCanonical`, `displayValue`, `displayUnit`, `cmToFtIn`, `ftInToInches`
- Validation: `validateEntry(input, {today})`, `RANGES`, `SOURCES`, `METHODS`, `describeProvenance`
- BMI: `calcBmi(kg, cm)`, `bmiSeries(weights, heights, {ageYears})`, `heightAt`
- Storage: `createRepo(adapter)` -> `add`, `update`, `remove`, `restore`, `purge`, `purgeAll`, `list`; `createMemoryAdapter()`
- Chart: `renderLineChartSVG({points, title, desc, unit})`, `chartTable`, `yScale`
- Export: `exportJSON`, `exportCSV`, `exportFileName`, `EXPORT_NOTE`
- Strings: `src/i18n/en.json` (all messages are keys; `{min}`, `{max}`, `{unit}` placeholders).
Writes return `{ok:true, record}`, `{ok:false, errors:[{field, code, params?}]}` or `{ok:false, needsConfirmation:true, warnings}`; repeat the call with `{confirmWarnings:true}` after the user confirms.

## 5. Known limitations
See STATUS-chat02. No UI yet; in-memory adapter only; not tested in a browser or on a device.

## 6. Code
`chat02/` folder: `src/`, `test/core.test.mjs`, `docs/`. Run `node --test test/core.test.mjs` (Node 22).
