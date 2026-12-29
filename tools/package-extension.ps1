# Builds repolens-extension.zip (manifest.json at the archive root) from extension/.
# Everything in extension/ ships except tests and markdown, so a new source file
# can no longer be forgotten (the old script listed files by hand).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'extension'
$output = Join-Path $root 'repolens-extension.zip'
$stage = Join-Path ([System.IO.Path]::GetTempPath()) 'repolens-extension-stage'

# Fail early if a file the manifest points at is missing.
$manifest = Get-Content (Join-Path $source 'manifest.json') -Raw | ConvertFrom-Json
$referenced = @($manifest.background.service_worker, $manifest.action.default_popup)
$manifest.content_scripts | ForEach-Object { $referenced += $_.js; $referenced += $_.css }
$manifest.icons.PSObject.Properties | ForEach-Object { $referenced += $_.Value }
foreach ($path in $referenced) { if (-not (Test-Path (Join-Path $source $path))) { throw "manifest.json references a missing file: $path" } }

if (Test-Path $output) { Remove-Item -LiteralPath $output -Force }
if (Test-Path $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage -Force | Out-Null
Copy-Item (Join-Path $source '*') $stage -Recurse -Exclude 'tests', '*.md'
Copy-Item (Join-Path $source 'README.md') $stage
New-Item -ItemType Directory -Path (Join-Path $stage 'licenses') -Force | Out-Null
Copy-Item (Join-Path $root 'THIRD_PARTY_NOTICES.md') (Join-Path $stage 'licenses\THIRD_PARTY_NOTICES.md')
# Windows PowerShell 5.1's Compress-Archive writes backslash entry names, which the
# Chrome Web Store and non-Windows unzippers reject; write forward-slash names instead.
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($output, 'Create')
try {
  Get-ChildItem -LiteralPath $stage -Recurse -File | ForEach-Object {
    $name = $_.FullName.Substring($stage.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $name, 'Optimal') | Out-Null
  }
} finally { $zip.Dispose() }
Remove-Item -LiteralPath $stage -Recurse -Force
Write-Output "Created $output"
