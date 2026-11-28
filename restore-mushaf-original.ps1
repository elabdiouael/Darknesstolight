# Script bach t-redd l-Mushaf 100% kif kan 9bel l-upgrade (byte-for-byte)
# Usage: .\restore-mushaf-original.ps1
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backup = Join-Path $root ".mushaf-backup"

if (-not (Test-Path $backup)) {
  Write-Error "Backup folder .mushaf-backup not found!"
  exit 1
}

$modifiedFiles = @(
  "ui/src/lib/quranMeta.ts",
  "ui/src/lib/mushafPages.ts",
  "ui/src/lib/readerPrefs.ts",
  "ui/src/i18n/dictionaries.ts",
  "ui/src/components/features/reader/Ornaments/Ornaments.tsx",
  "ui/src/components/features/reader/ReaderSettings/ReaderSettings.tsx",
  "ui/src/components/features/reader/ReaderSettings/ReaderSettings.module.css",
  "ui/src/components/features/reader/MushafReader/MushafReader.tsx",
  "ui/src/components/features/reader/MushafReader/MushafReader.module.css"
)

foreach ($f in $modifiedFiles) {
  $src = Join-Path $backup $f
  $dst = Join-Path $root $f
  if (Test-Path $src) {
    Copy-Item -Path $src -Destination $dst -Force
    Write-Host "Restored: $f" -ForegroundColor Green
  }
}

$addedPaths = @(
  "ui/src/lib/mushafUnits.ts",
  "ui/src/lib/ambientAudio.ts",
  "ui/src/components/three/MushafAtmosphere",
  "ui/src/components/features/reader/AtelierBar"
)

foreach ($p in $addedPaths) {
  $target = Join-Path $root $p
  if (Test-Path $target) {
    Remove-Item -Path $target -Recurse -Force
    Write-Host "Removed added: $p" -ForegroundColor Yellow
  }
}

Write-Host "`nDone! Koulchi rje3 kif kan 9bel l-upgrade dyal l-Mushaf." -ForegroundColor Cyan
