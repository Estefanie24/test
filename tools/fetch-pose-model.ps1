# Windows PowerShell: downloads the official MediaPipe Pose Landmarker (lite) model into vendor\mediapipe\.
# Run from the kyrosia folder:  powershell -ExecutionPolicy Bypass -File tools\fetch-pose-model.ps1
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
$url = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task"
$out = "vendor\mediapipe\pose_landmarker_lite.task"
Invoke-WebRequest -Uri $url -OutFile $out
$len = (Get-Item $out).Length
Write-Host "Saved $out ($len bytes)"
Get-FileHash $out -Algorithm SHA256 | Format-List
Write-Host "Record the SHA256 above in docs\THIRD-PARTY.md so later downloads can be compared."
