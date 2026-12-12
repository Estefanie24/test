# Device test checklist (Role 13) for the user to run on real phones
Please report each line as **Pass / Fail / Not tested**, with the phone model, OS version and browser. A screenshot helps for any Fail. Only you can move a module to Approved.

## 0. Setup
- [ ] The pose model was fetched (`tools/fetch-pose-model.ps1` on Windows, `.sh` on Mac/Linux). Write its SHA-256 into docs/THIRD-PARTY.md.
- [ ] The app opens over **https** or **localhost** (needed for the camera and install). See README "Run on a phone".

## 1. Install and shell (Android Chrome, then iOS Safari)
- [ ] Onboarding: Start stays disabled until both boxes are ticked.
- [ ] All 5 tabs open. The avatar menu opens My Health and Profile & Settings.
- [ ] "Add to Home screen" or "Install" works, and the icon looks right.
- [ ] After installing, airplane mode on → the app still opens (offline).
- [ ] Text zoom at 200 %: nothing cut off. TalkBack / VoiceOver reads the tab names.

## 2. DailyCare, Garden, achievements
- [ ] Add a glass; its size changes in Settings (try 300).
- [ ] Sleep 7.5 and steps 4200 save. Sleep 25 shows an error.
- [ ] Garden: plant a seed. Today's drops light up for water, sleep and steps.
- [ ] Do nothing for 1+ days, then reopen → the plant is unchanged (no wilting) and "welcome back" appears after 7+ days.
- [ ] Achievement toasts appear once each.

## 3. Nutrition
- [ ] Log a meal with ingredients and a custom food. Delete it.
- [ ] Brew by tapping. Then turn on "motion sensors" in Settings and brew by moving the phone (iOS should ask for motion permission).
- [ ] The collection count goes up, and potion images look clean (note any visible checker squares).

## 4. My Health
- [ ] The consent prompt appears before the first save.
- [ ] Add height, weight (try 64,5 with a comma), and body fat with no method (error) then with a method.
- [ ] Switch to imperial in Settings: values show as ft/in and lb.
- [ ] Chart is readable. "Show as table" works.
- [ ] Edit an entry → "Earlier versions" shows the old value. Delete → Undo works.
- [ ] Export the CSV and open it in a spreadsheet. A note starting with `=1+1` stays text.

## 5. Care (rehab slice). Most important: live feedback on the device
- [ ] Safety screen shown; Start stays disabled until "I have read this" is ticked.
- [ ] Test mode runs, clearly labelled, and stores nothing.
- [ ] Camera: allow it. Stand about 2–3 m away so your whole body is in view.
  - [ ] Side arm raise (facing the camera): green at shoulder height, yellow a bit above, red well above; leaning sideways turns it red.
  - [ ] Mini squat (side-on): green when shallow, yellow when deeper, red when deep.
  - [ ] Standing march (side-on, holding a chair): green on a gentle lift; a big lean turns it red.
  - [ ] Walk out of the frame → grey "Step back…", **never red**.
  - [ ] Reps count correctly over 5 slow reps.
  - [ ] Feedback lag feels immediate (estimate: under ¼ second?). The phone does not get hot within 3 minutes.
- [ ] Recording is disabled until "Allow saving exercise videos" is on. Then record → Save gives a .webm file (note: iOS may not support it; report what happens).
- [ ] Share stays disabled until its own consent is on; then the share sheet opens.
- [ ] Answering "Painful" shows the stop advice.
- [ ] With "Save session summaries" off, nothing appears in Recent sessions; turn it on and it appears.

## 6. Privacy
- [ ] Settings → Delete all my data → the app returns to onboarding, and the old data is gone.
- [ ] Turn off "Save my body measurements" → it offers to delete existing measurements.

## Known issues to expect (not bugs to report)
- The pose model must be fetched once by the installer.
- On iOS, video recording format support is unknown.
- The Longevity Elixir image is a placeholder.
- The Spanish text is a draft.

## v0.2 additions (Galaxy A56 first, then a low-end Android, iPhone at the end)
- [ ] Each page opens from Kyrosia and its back button returns to the right tab: Relaxation, Crystal Focus, Rhythm, Route Lab, Nutrition Quest Explorer, Motion Lab, the 3 Extra games.
- [ ] Route Lab outdoors: Start → Kyrosia asks for **motion**, then **GPS** (then Android's own prompts). Walk 2–3 minutes: steps count, the route draws on the map, "© OpenStreetMap contributors" is visible.
- [ ] Save walk → asks "Save your walks" once. Add steps to today → Kyrosia asks to confirm → Wellness shows the steps "estimated by the phone's motion sensor".
- [ ] Garden: after a 30 s+ breathing session, a 30 s+ Rhythm session and a saved walk, the Relaxation and Movement drops light up.
- [ ] Billiards / Aether: motion asked only once for all games; "Not now" leaves touch controls working; 3D runs smoothly (note the frame rate feel on the low-end phone).
- [ ] Settings → Motion Lab works; Credits page opens.
- [ ] Withdraw "Save your walks" → it offers to delete walks. Delete all my data → walks are gone too.
- [ ] Airplane mode after one full visit: Kyrosia opens; pages visited before also open (maps need internet).
- [ ] **iPhone (later):** motion prompt appears after Kyrosia's Allow; GPS prompt; Extra games tilt; Route Lab steps.
