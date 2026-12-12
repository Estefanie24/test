# Third-party components
| Component | Version | Licence | Where | Network at runtime | Notes |
|---|---|---|---|---|---|
| @mediapipe/tasks-vision (vision_bundle.mjs + wasm) | 1.2.3 (npm) | Apache-2.0 | vendor/mediapipe/ | Same origin only | Contains a usage-metrics uploader to `https://odml.pa.googleapis.com/v1/log` (about every 60 s). **Blocked by the app's CSP.** Google's README says apps that allow it must obtain consent. |
| Pose Landmarker lite model (`pose_landmarker_lite.task`) | "latest" | Apache-2.0 (MediaPipe model card; verify) | vendor/mediapipe/ (**not included in the zip**; run tools/fetch-pose-model.sh or .ps1) | Same origin only | Official URL: storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task. Record its SHA-256 here after download: `__________` |
| Generated images (Gemini) | — | Google generative-AI terms (**unread**) | assets/art/ | — | Internal prototype use only until the terms are read |

SHA-256 of the vendored runtime (from npm 1.2.3):
- vision_bundle.mjs `fb0c02c296f44ce0cc324ba16bd646d8773eb4a7847db4019cc4d0430db7a9b5`
- wasm/vision_wasm_internal.js `2aa5fd3fdd3d8208cd7587df0bb19fb6925c4ea16a76dd025aedc1f64d6a6309`
- wasm/vision_wasm_internal.wasm `225bc06c0f51a9cf31fea0e9e0b0243e9e01fb5ef332cc1a7fa6656dbdfdaabf`

| three.js | r128 | MIT | `three.min.js` (root) | Same origin | Used by Aether Cauldron and 3D Billiards Lab |
| Leaflet / Leaflet.heat | 1.9.4 / 0.2.0 | BSD-2-Clause | `vendor/leaflet/` | Same origin | Route Lab map |
| OpenStreetMap tiles | — | ODbL (data), tile usage policy | loaded from `tile.openstreetmap.org` | **Yes (only external request in the app)** | Attribution on the map; Referer kept as the policy asks |

No fonts or CDNs are loaded. Argyria (same author) is now part of Kyrosia.
