$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'extension'
$output = Join-Path $root 'repolens-extension.zip'
$stage = Join-Path ([System.IO.Path]::GetTempPath()) 'repolens-extension-stage'
if (Test-Path $output) { Remove-Item -LiteralPath $output -Force }
if (Test-Path $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage -Force | Out-Null
Copy-Item (Join-Path $source 'manifest.json'),(Join-Path $source 'background.js'),(Join-Path $source 'config.js'),(Join-Path $source 'content.js'),(Join-Path $source 'issue.js'),(Join-Path $source 'pr.js'),(Join-Path $source 'popup-v2.html'),(Join-Path $source 'popup-v2.js'),(Join-Path $source 'popup.css'),(Join-Path $source 'repolens-actions.js'),(Join-Path $source 'repolens-pr-tools.js'),(Join-Path $source 'pr-tools.css'),(Join-Path $source 'repolens-community-tools.js'),(Join-Path $source 'community-tools.css'),(Join-Path $source 'LICENSE.batsy'),(Join-Path $source 'README.md') $stage
Copy-Item (Join-Path $source 'lib') (Join-Path $stage 'lib') -Recurse
Copy-Item (Join-Path $source 'ui') (Join-Path $stage 'ui') -Recurse
Copy-Item (Join-Path $source 'icons') (Join-Path $stage 'icons') -Recurse
New-Item -ItemType Directory -Path (Join-Path $stage 'licenses\batsy') -Force | Out-Null
Copy-Item (Join-Path $source 'upstream-batsy\LICENSE') (Join-Path $stage 'licenses\batsy\LICENSE')
Copy-Item (Join-Path $source 'upstream-batsy\UPSTREAM_COMMIT.txt') (Join-Path $stage 'licenses\batsy\UPSTREAM_COMMIT.txt')
Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $output
Remove-Item -LiteralPath $stage -Recurse -Force
Write-Output "Created $output"
