# Uploading Kyrosia to GitHub (web, no command line)
Repository: https://github.com/Estefanie24/Kyrosia · site after publishing: https://estefanie24.github.io/Kyrosia/

GitHub's web upload takes about 100 files at a time and files up to 25 MB, so upload in **2 batches**.
Unzip `kyrosia-v0.2.0.zip` first, then open the `kyrosia` folder.

## Once, before uploading: the pose model
Run `tools\fetch-pose-model.ps1` (Windows PowerShell) inside the `kyrosia` folder. It saves
`vendor\mediapipe\pose_landmarker_lite.task` (about 5–6 MB). Without it the Care camera shows "model not installed".

## Batch 1 (≈86 files)
In the repository: **Add file → Upload files**, then drag from the `kyrosia` folder:
- the files at the top: `index.html`, `manifest.webmanifest`, `sw.js`, `three.min.js`, `README.md`, `PROJECT-STATE.md`, `package.json`
- the folders: `src`, `shared`, `aether-cauldron`, `billiards`, `crystal-focus`, `motion-lab`, `nutrition-quest`, `relaxation-sanctuary`, `rhythm-motion`, `route-lab`, `zone-runner`, `contracts`, `docs`, `tests`, `tools`

Commit message: `Kyrosia v0.2.0 part 1`. Press **Commit changes**.

## Batch 2 (≈78 files)
**Add file → Upload files** again and drag the folders `assets` and `vendor`. Commit message: `Kyrosia v0.2.0 part 2`.

Drag **folders from Chrome or Edge** so the subfolders are kept. Check on GitHub that you see `assets/argyria/music/…` and `vendor/leaflet/images/…`.

## Publish
**Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save.**
After 1–2 minutes the site is at https://estefanie24.github.io/Kyrosia/. Open it on the Galaxy A56 in Chrome.

## Later versions
Upload only the files listed as changed in the release notes. Re-uploading a file with the same path replaces it.
If a phone still shows the old version, close the app and open it again (the service worker updates in the background).
