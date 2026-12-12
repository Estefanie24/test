# Kyrosia framework memo, module template and art kit (Role 01)
3 Dec 2026

## Framework decision for the MVP (decided inside the shell's scope; reversible)
- **Plain ES modules, no framework, no build step, no runtime dependencies.** The app is served as static files.
  - Reasons: this matches the existing My Health core (framework-neutral ES modules). It needs zero paid or third-party services. It is easy to audit. It avoids pre-empting the web-or-native decision (PWA vs Expo/React Native), which stays open until after the live-pose prototype on real phones.
- PWA: `manifest.webmanifest` plus a generated service worker (`node tools/build-sw.mjs`) that works offline.

## Module interface
Each module lives in `src/modules/<name>/` and exports:
```js
export async function render(container, ctx) { /* draw into container; may return a cleanup function */ }
export function init(ctx) { /* optional: subscribe to events at boot */ }
export async function homeCard(ctx) { /* optional: return an element for Home, or null */ }
```
`ctx` provides:
- `t`: i18n function, with `t.num` and `t.date`
- `data`: DataService
- `bus`: EventBus
- `consent`: ConsentService
- `dailycare`, `achievements`
- `profile` and `saveProfile()`
- `today()`, `nav(route)`, `rerender()`

**Rules:**
- A module never imports another module.
- Pure logic lives in a separate file that has no DOM, so it can be tested in Node.
- All strings are i18n keys, in both `en` and `es`.
- User text is set with `textContent`, never `innerHTML`.

## Navigation (confirmed)
- Bottom tabs: Home · Wellness · Nutrition · Garden · Care.
- Avatar menu: My Health · Profile & Settings.
- Hash routes: `#/home` and so on, with `?v=` for sub-views.

## Design tokens (`src/styles.css`)
- Confirmed palette:
  - Midnight Navy #111A2E (text, hero cards)
  - Mystic Teal #35B8AE
  - Crystal Blue #79BDEB
  - Lavender #A995E8
  - Vitality Gold #E9BD65
  - Soft Ivory #F2F1E9 (background)
- Derived, not part of the confirmed palette: deep teal #1E7F78 (buttons; white text passes contrast), leaf #3F9A72, plus green, amber and red **for rehab feedback only**.
- Light theme by default (Ivory with Navy). A dark theme is optional.
- Touch targets are at least 44 px. Focus ring in Crystal Blue. Respects reduced-motion settings.
- System fonts only, so no font downloads.

## Art kit
| Asset | Source | Where |
|---|---|---|
| App icon, logo, all UI icons | Code-drawn SVG | `src/core/art.mjs`, `assets/icons/` |
| Garden plants (4 species × 5 stages) | Code-drawn SVG; **no wilted state exists** | `plantSVG()` |
| Brewing vortex | CSS animation (replaces the sprite sheets) | `.vortex` |
| Rehab skeleton overlay (AR) | Canvas, coloured by feedback status | `care/ui.mjs` |
| 11 potions, 6 ingredients | Gemini images; baked-in checkerboard removed by script; WebP | `assets/art/` (see docs/ART-INVENTORY.md) |
| Placeholder flask | Code-drawn SVG (Longevity art failed clean-up) | `flaskSVG()` |

**Image rules for future Gemini prompts:**
- Ask for a **plain, flat, solid background**, Soft Ivory #F2F1E9 or pure white, instead of "transparent". Gemini paints a fake checkerboard when asked for transparency.
- Square images at 1024 px.
- Keep the Luminous Biophilic Fantasy style.
- Do not put text in images.
