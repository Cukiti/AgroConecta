param([string]$Aseprite='C:/Program Files (x86)/Steam/steamapps/common/Aseprite/Aseprite.exe')
$ErrorActionPreference='Stop'
$artRoot=$PSScriptRoot.Replace('\','/')
node (Join-Path $PSScriptRoot 'build-kit.mjs')
if($LASTEXITCODE -ne 0){throw 'Drawing preparation failed'}
& $Aseprite --batch --script-param "root=$artRoot" --script (Join-Path $PSScriptRoot 'build-kit.lua') | Out-Host
if($LASTEXITCODE -ne 0){throw 'Aseprite source creation failed'}
$manifest=Get-Content (Join-Path $PSScriptRoot 'manifest.json') -Raw | ConvertFrom-Json
foreach($asset in $manifest.assets){foreach($variant in $asset.variants){
  $source=Join-Path $PSScriptRoot $variant.source
  if(-not(Test-Path -LiteralPath $source)){throw "Source missing: $source"}
  & $Aseprite --batch --list-tags --list-layers $source --sheet-type horizontal --format json-hash --sheet (Join-Path $PSScriptRoot $variant.sheet) --data (Join-Path $PSScriptRoot $variant.metadata) | Out-Null
  if($LASTEXITCODE -ne 0){throw "Atlas export failed: $($asset.id)"}
  & $Aseprite --batch --frame-range 0,0 $source --save-as (Join-Path $PSScriptRoot $variant.static) | Out-Null
  if($LASTEXITCODE -ne 0){throw "PNG export failed: $($asset.id)"}
  foreach($relative in @($variant.static,$variant.sheet,$variant.metadata)){if(-not(Test-Path -LiteralPath (Join-Path $PSScriptRoot $relative))){throw "Export missing: $relative"}}
}}
Write-Output 'Kit exports complete'
& $Aseprite --batch --script-param "root=$artRoot" --script (Join-Path $PSScriptRoot 'build-mobile.lua') | Out-Host
if($LASTEXITCODE -ne 0){throw 'Mobile tree creation failed'}
& $Aseprite --batch --list-tags --list-layers (Join-Path $PSScriptRoot 'tree-corner-mobile.aseprite') --sheet-type horizontal --sheet (Join-Path $PSScriptRoot 'exports/tree-corner-mobile.sheet.png') --data (Join-Path $PSScriptRoot 'exports/tree-corner-mobile.json') | Out-Null
if($LASTEXITCODE -ne 0){throw 'Mobile tree atlas failed'}
& $Aseprite --batch --frame-range 0,0 (Join-Path $PSScriptRoot 'tree-corner-mobile.aseprite') --save-as (Join-Path $PSScriptRoot 'exports/tree-corner-mobile.png') | Out-Null
if($LASTEXITCODE -ne 0){throw 'Mobile tree PNG failed'}
& $Aseprite --batch --script-param "root=$artRoot" --script (Join-Path $PSScriptRoot 'review-sheet.lua') | Out-Host
if($LASTEXITCODE -ne 0){throw 'Review sheet failed'}
foreach($variantName in @('on-light','on-dark')){
  & $Aseprite --batch --frame-range 0,0 (Join-Path $PSScriptRoot "review/contact-$variantName.aseprite") --scale 3 --save-as (Join-Path $PSScriptRoot "review/contact-$variantName.png") | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Review PNG failed'}
}
& $Aseprite --batch (Join-Path $PSScriptRoot 'review/contact-on-light.aseprite') --scale 2 --save-as (Join-Path $PSScriptRoot 'review/gestures.gif') | Out-Null
if($LASTEXITCODE -ne 0){throw 'Review GIF failed'}
& $Aseprite --batch (Join-Path $PSScriptRoot 'tree-corner-mobile.aseprite') --tag breeze --scale 2 --save-as (Join-Path $PSScriptRoot 'review/tree-mobile.gif') | Out-Null
if($LASTEXITCODE -ne 0){throw 'Mobile GIF failed'}
