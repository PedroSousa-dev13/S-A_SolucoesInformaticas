param(
    [string] $Config = (Join-Path $PSScriptRoot 'site.config.json')
)

$ErrorActionPreference = 'Stop'

$cfg = Get-Content -Path $Config -Raw -Encoding UTF8 | ConvertFrom-Json
$dist = Join-Path $PSScriptRoot 'dist'
$templates = Join-Path $PSScriptRoot 'templates'
$assets = Join-Path $PSScriptRoot 'assets'

if (-not (Test-Path $templates)) { throw "Falta $templates" }
if (-not (Test-Path $assets)) { throw "Falta $assets" }

# Limpa e recria dist/
if (Test-Path $dist) { Remove-Item -Path $dist -Recurse -Force }
New-Item -Path $dist -ItemType Directory -Force | Out-Null

# Assets (CSS, JS, imagens, Bootstrap) - sem dependencia de .NET.
Get-ChildItem -Path $assets | Copy-Item -Destination $dist -Recurse -Force

$utf8 = [System.Text.UTF8Encoding]::new($false)
$count = 0

Get-ChildItem -Path $templates -Recurse -File | ForEach-Object {
    $relative = $_.FullName.Substring($templates.Length + 1)
    $destination = Join-Path $dist $relative
    $parent = Split-Path -Path $destination -Parent
    if (-not (Test-Path $parent)) { New-Item -Path $parent -ItemType Directory -Force | Out-Null }

    $text = Get-Content -Path $_.FullName -Raw -Encoding UTF8
    $text = $text.Replace('{{BASE}}', [string]$cfg.base)
    $text = $text.Replace('{{SITE_URL}}', [string]$cfg.siteUrl)
    $text = $text.Replace('{{SITE_TITLE}}', [string]$cfg.siteTitle)
    $text = $text.Replace('{{CONTACT_EMAIL}}', [string]$cfg.contactEmail)
    $text = $text.Replace('{{CONTACT_PHONE}}', [string]$cfg.contactPhone)
    $text = $text.Replace('{{CONTACT_ADDRESS}}', [string]$cfg.contactAddress)
    $text = $text.Replace('{{HOURS}}', [string]$cfg.hours)

    [System.IO.File]::WriteAllText($destination, $text, $utf8)
    $count++
}

New-Item -Path (Join-Path $dist '.nojekyll') -ItemType File -Force | Out-Null

# Publica tambem na raiz do repositorio, para o GitHub Pages (Deploy from a branch
# -> main -> / (root)) funcionar sem configuracao adicional.
Get-ChildItem -Path $dist -Force | Copy-Item -Destination $PSScriptRoot -Recurse -Force

Write-Host "Site estatico gerado em $dist ($count paginas) e copiado para a raiz."
Write-Host "Base: $($cfg.base) | Contacto: $($cfg.contactEmail)"