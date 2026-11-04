param(
  [Parameter(Mandatory)][string]$Image,
  [Parameter(Mandatory)][string]$PreviewOrigin
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if ($Image -notmatch '^us-east1-docker\.pkg\.dev/agroconecta-2026/agroconecta/app[:@][a-zA-Z0-9:._-]+$') { throw 'Use an image from the AgroConecta repository.' }
if ($PreviewOrigin -notmatch '^https://agroconecta-2026--b8-review-[a-z0-9]+\.web\.app$') { throw 'Use the exact b8-review Hosting origin.' }
function Check-Exit { if ($LASTEXITCODE -ne 0) { throw 'Preview deployment stopped; inspect the command output.' } }
# No production traffic is moved. Existing SMTP and secret references are preserved.
gcloud run deploy agroconecta --image=$Image --region=us-east1 --project=agroconecta-2026 --no-traffic --tag=b8-review "--update-env-vars=WEB_ORIGIN=$PreviewOrigin" --format='value(status.latestReadyRevisionName)'
Check-Exit
# pinTag binds this preview to the new revision instead of the production route.
npx firebase hosting:channel:deploy b8-review --config firebase.preview.json --project agroconecta-2026 --expires 7d --non-interactive
Check-Exit
