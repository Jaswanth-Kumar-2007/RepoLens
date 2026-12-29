$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'extension'
$output = Join-Path $root 'repolens-extension.zip'
if (Test-Path $output) { Remove-Item -LiteralPath $output -Force }
Compress-Archive -Path (Join-Path $source '*') -DestinationPath $output
Write-Output "Created $output"
