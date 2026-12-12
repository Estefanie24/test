# Kyrosia consent catalogue (Role 12): DRAFT for legal and privacy review
Version 1.1.0 · text version `draft-1` · 3 Dec 2026 · Code: `CONSENTS` in `src/core/contracts.mjs`; wording in `src/i18n/en.mjs` (`consent.*`).

I am not a lawyer. Everything below is a draft for professional review before any release.

## Rules
1. Each purpose has its own consent. All consents are **off by default**. Nothing is pre-ticked.
2. A consent is stored with the text version and a timestamp, plus a history log of up to 50 changes.
   - If the text version changes, every earlier grant stops counting and the user is asked again.
3. Withdrawal works like this:
   - Collection stops immediately, and the DataService refuses new writes.
   - The UI then offers to delete the data already collected under that consent.
   - Deletion is never blocked.
4. "Delete all my data" (Settings) erases every record, every consent and the offline cache.
5. A consent marked `available: false` is listed so the user can see it exists, but it cannot be turned on in this build.

## Catalogue
| ID | Purpose | Data class | Default | Available in MVP | Gate |
|---|---|---|---|---|---|
| core.local.storage | Store what the user enters in this browser so the app works | A/B | off (required at onboarding) | yes | Onboarding, together with the 18+ confirmation |
| health.measurements.store | Save body measurements (My Health) | C | off | yes | Before the first save; the DataService enforces it |
| care.sessions.store | Save session summaries (no images) | C | off | yes | DataService |
| care.camera.live | Use the camera for live feedback, processed on the device, nothing stored | C | off | yes | Before the camera starts |
| care.video.save | Record a session and save it as a file on the device | C | off | yes | Record button disabled without it |
| care.video.share | Share a recording via the device's share menu | C | off | yes | Share button disabled without it |
| care.video.cloud | Send video to a cloud service for analysis | C | off | **no** | Not built (GVHMR / Gate 3 decision) |
| motion.sensors | Read phone tilt and movement in activities and games (brewing, Rhythm, Route Lab steps, Extra games); live only | B | off | yes | One permission for all pages. Asked by `shared/kyrosia-gate.js` **before** the browser/iOS prompt, which is then requested inside the same tap |
| location.use | GPS in Route Lab and Motion Lab, used on the device only | C | off | yes | Gate wraps `navigator.geolocation`; refusal = the page gets "permission denied" |
| route.tracks.store | Save walks (steps, distance, route points) on the device | C | off | yes | Asked when saving a walk. Withdrawing offers to delete saved walks |
| nutrition.video.save | Save a cooking video | B | off | **no** | Feature planned, not built |
| nutrition.video.share | Share a cooking video | B | off | **no** | Feature planned, not built |
| nutrition.video.cloud | Cloud analysis of a cooking video | B | off | **no** | Not built |

The three video consents (save, share, cloud) are separate for both Care and Nutrition, as confirmed. A test checks that they are independent.

## Other privacy controls in the build
- A Content-Security-Policy limits all loading and connections to the app's own origin.
  - This blocks the usage-metrics upload that MediaPipe Tasks sends to Google (verified in a browser test: 2 blocked attempts, 0 requests left the origin).
  - The block is a meta-tag CSP. If the app is later served with HTTP headers, repeat the same policy as a header.
- There is no telemetry, no analytics and no third-party font or CDN.
- Age: users confirm they are 18 or older. Under-18 support is out of scope for the MVP. The final policy is still an open decision.

## Open items for the reviewer
- Lawful basis and wording per launch region (regions undecided).
- Whether video recording of oneself counts as special-category data in the target regions.
- Retention: currently "until the user deletes it", with no automatic expiry.
- Whether to add encryption at rest before any non-private build.
