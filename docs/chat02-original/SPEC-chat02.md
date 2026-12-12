# SPEC-chat02 - Personal Health Profile (My Health)
Version 0.1 - 14 Nov 2026 - Chat 02 - Status: Planning/In development

## 1. Purpose
Let an adult user record and review their own body measurements over time: height, weight, body composition and a calculated BMI, with the source and method of every value always visible. General wellness only: no diagnosis, no targets, no judgement, no rewards for any body outcome.

## 2. Users
Adults (18+, MVP). Minors unsupported (A4). Metric or imperial units, set in Profile & Settings (owner: Chat 11/Profile; this module reads `unitSystem`).

## 3. Features (all confirmed features of the module; none omitted)
| # | Confirmed feature | Where in this spec |
|---|---|---|
| F1 | Height and weight with date and history | S1, S2, S3 |
| F2 | Body composition: body fat %, fat mass, muscle mass, other available measures, each with date, source, method | S2, S3, S4 |
| F3 | BMI calculated from height and weight, with history and visual progress charts | S3, S5 |
| F4 | Manual entry, editing, correction | S2, S4 (revision history) |
| F5 | Historical records | S3, S4 |
| F6 | Data source identification | every record, every screen |
| F7 | Optional export | S6 (JSON, CSV) |
| F8 | Metric and imperial units | S2, S3 |
| F9 | Summary card on Home | S7 |

Not built now (per proposal): waist, blood pressure, resting heart rate. ("Other measure" lets the user store a custom value, for example a waist in cm, as a free-form entry with name/unit/source/method; it is not a dedicated waist feature, has no logic or charts of its own beyond the generic line chart.)

## 4. Rules
- BMI is an indicator, not a health assessment. The note is shown wherever BMI appears (`bmi.note`).
- Estimated or manually entered values are never shown as clinically verified. Every record shows a "Not clinically verified" line plus source and method (`describeProvenance`). No "verified" state exists in the MVP.
- Neutral wording. No category labels for BMI (no underweight/overweight/etc.), no good/bad colours, no goal lines, no streaks, no rewards, no XP for weight change. Charts use one neutral colour.
- BMI not shown for under 18 (`bmiSeries` returns `under18`). MVP is 18+ anyway.
- No health data in logs. No third-party requests. No telemetry.

## 5. Screens (built after Chat 01's module template)
S1 **My Health overview**: latest height, weight, BMI, latest composition values; "Add entry"; links to history and export. Empty state (one illustration requested from Chat 01).
S2 **Add / edit entry**: measure type, value, unit (per profile system, switchable per entry), date (default today), source, method (required for composition), note. Inline errors from i18n keys; warnings need an explicit "Save anyway".
S3 **History** per measure: list newest first, each row value, date, source, method, "Not clinically verified"; filter by measure; tap to open S4.
S4 **Entry detail**: values, provenance, revision history (previous values), Edit, Delete (soft, with Undo), Restore.
S5 **Progress charts**: weight, BMI, body fat %, fat mass, muscle mass; line chart drawn in code; "Show as table" alternative.
S6 **Export**: JSON or CSV, user-triggered, file saved on the device only; note text included.
S7 **Home summary card**: latest weight and BMI with date; opens S1. Shows nothing judgemental; hidden BMI when unavailable.

## 6. Data (all class C, restricted health data; owner: Chat 02; storage: Chat 11 DataService)
Collection `kyrosia.myhealth.measurements` (one record per measurement):
| Field | Type / unit | Notes |
|---|---|---|
| id | string (uuid) | |
| type | enum: height, weight, body_fat_pct, fat_mass, muscle_mass, other | immutable after creation |
| value | number, canonical: cm, kg, % (4 dp) | for `other`: in `unit` |
| unit | cm / kg / % / free text (other, max 12 chars) | canonical unit |
| date | ISO date YYYY-MM-DD | not in future, not before 1900 |
| source | enum: manual, smart_scale, clinic_report, gym_device, imported_file, other | required, all types |
| method | enum: bioimpedance, dexa, skinfold, tape_measure, scale, stadiometer, self_estimate, calculated, other | required for composition types; optional for height/weight |
| name | string max 40 | `other` only |
| note | string max 500 | optional |
| enteredValue, enteredUnit | number, string | what the user typed (kg/lb, cm/in) |
| createdAt, updatedAt | ISO timestamp | |
| rev, history[] | int, snapshots | corrections keep previous versions |
| deletedAt | timestamp or null | soft delete |
BMI is **derived, never stored**. It is recomputed from height and weight entries.
Profile reads (not owned here): `unitSystem`, optional `ageYears` or birth year (from Chat 11/Profile; assumption A2 below).

## 7. Validation ranges (canonical units; logged as DR-02-002)
| Measure | Hard (reject) | Soft (warn, confirm) |
|---|---|---|
| height | 100 to 250 cm | outside 130 to 220 cm |
| weight | 20 to 500 kg | outside 35 to 250 kg |
| body fat % | 2 to 70 % | outside 4 to 60 % |
| fat mass | 0.5 to 300 kg | outside 1 to 200 kg |
| muscle mass | 5 to 150 kg | outside 10 to 100 kg |
| other | 0 to 1,000,000 | none |
Cross-check: fat or muscle mass above the most recent weight (within 30 days) gives a soft warning. Dates: valid calendar day, not in the future. Decimal comma or point accepted. These are data-entry plausibility checks, not clinical thresholds, and are never described as healthy/unhealthy ranges.

## 8. Permissions and privacy
- Data class C. Needs the consent defined by Chat 12's catalogue before first save (assumption A3). Until it arrives the module calls a `consentGranted()` hook that defaults to allow in development builds only.
- Stays on device. Export is the only way data leaves the module, user-triggered, to a local file.
- Stated honestly in privacy copy (Chat 12 writes it): browser storage is not encrypted at rest in the MVP.

## 9. Dependencies
Chat 01 (module template, tokens, charts container, empty-state illustration); Chat 11 (DataService, event catalogue, Home card, unit and age from Profile); Chat 12 (consent, privacy copy, data class C rules).
Events published (assumed names, to register with Chat 11): `myhealth.measurement.added|updated|deleted` with payload `{id, type, date}` only, **never the value**.

## 10. Error handling
Every validation code has an i18n message (test-checked). Storage failure: show a neutral retry message, keep the form contents. Unknown record id: `record.notFound`. Update of `type`: `type.immutable`. Export with no records: disabled with explanation. Chart with no data: empty state, with one point: dot only.

## 11. Accessibility baseline
Chart has `role=img`, title and description, plus a table alternative. Colour is never the only carrier of meaning. Touch targets 44 px, labels on all inputs, errors linked to fields, supports 200% text zoom, light and dark themes via tokens.

## 12. Tests and acceptance
Core logic: `node --test` (16 tests: units, validation, BMI, repository, chart, export, privacy scan, i18n completeness). UI tests, keyboard/screen reader pass and physical-device checks follow once screens exist.
Acceptance for MVP: F1 to F9 work on a real device; all error cases handled; no judgemental wording; export opens in a spreadsheet without formula execution; Chat 13 report.

## 13. Assumptions (also in STATUS)
A1 Chat 11 DataService offers async get/put/delete/list on named collections. A2 Profile provides `unitSystem` and optionally `ageYears`; if age is unknown the user is treated as an adult (MVP is 18+). A3 Consent hook per Chat 12 not yet defined. A4 UI framework unknown; core is framework-neutral ES modules.
