# Proposal addendum: Augmented Reality (AR)
3 Dec 2026 · Status: **added to the proposal at the user's request ("use AR, not VCR")**. Scope beyond the first item is a **proposal awaiting the user's decision**.

This addendum replaces the earlier open item "add VCR to the proposal". VCR is withdrawn.

## What AR means in Kyrosia
AR here means drawing digital guidance over the live camera view of the user's real world, on the device.

## Proposed AR items
| # | Item | Module / phase | Status |
|---|---|---|---|
| AR-1 | Live pose overlay: a skeleton drawn over the mirrored camera image. The joints being measured are coloured green, yellow or red in real time. | Care / rehab slice, MVP | **Implemented** (executed in a browser with a fake camera; not yet verified on a physical device) |
| AR-2 | Target guides in the camera view: a ghost arc showing the guided movement range, a "start here" outline. | Care, Phase 1–2 | Proposal |
| AR-3 | Form overlay for Motion Lab and Rhythm of Motion, using the same pose engine. | Phase 2 | Proposal |
| AR-4 | "Garden in your room": place the Vitality Garden on a table through the camera (WebXR on Android Chrome; iOS Safari lacks WebXR, so iOS would need the native path). | Garden, Phase 2+ | Proposal; depends on the web-or-native decision |
| AR-5 | Nutrition: hold up a real ingredient and see it float into the cauldron. Recognising food needs a model and has accuracy and claim risks. | Nutrition, Phase 2+ | Proposal; needs review |

## Constraints that carry over
- AR is processed on the device. Camera frames are never stored or sent unless the user records a video under the three video consents.
- AR adds no extra consent beyond `care.camera.live`. A future camera use in another module needs its own consent.
- Visual feedback must keep a text cue and an icon, never colour alone.
- No paid services. WebXR and MediaPipe are free.
- iOS native AR (ARKit through Expo or React Native) would face the paid-developer-account issue already noted for store publishing.

## Decision needed from the user
Which of AR-2 to AR-5 enter the plan, and in which phase.
