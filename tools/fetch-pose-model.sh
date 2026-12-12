#!/usr/bin/env sh
# Downloads the official MediaPipe Pose Landmarker (lite) model from Google into vendor/mediapipe/.
# Run once from the kyrosia folder:  sh tools/fetch-pose-model.sh
# The app then loads the model from its own origin; nothing is fetched from Google at runtime.
set -e
cd "$(dirname "$0")/.."
URL="https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task"
OUT="vendor/mediapipe/pose_landmarker_lite.task"
curl -fL "$URL" -o "$OUT"
SIZE=$(wc -c < "$OUT")
echo "Saved $OUT ($SIZE bytes)"
if command -v sha256sum >/dev/null; then sha256sum "$OUT"; else shasum -a 256 "$OUT"; fi
echo "Record the sha256 above in docs/THIRD-PARTY.md so later downloads can be compared."
