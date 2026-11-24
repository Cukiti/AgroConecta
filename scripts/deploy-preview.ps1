param(
  [Parameter(Mandatory)][string]$Image,
  [Parameter(Mandatory)][string]$PreviewOrigin
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if ($Image -notmatch '^us-east1-docker\.pkg\.dev/agroconecta-2026/agroconecta/app[:@][a-zA-Z0-9:._-]+$') { throw 'Use an image from the AgroConecta repository.' }
if ($PreviewOrigin -notmatch '^https://agroconecta-2026--b8-review-[a-z0-9]+\.web\.app$') { throw 'Use the exact b8-review Hosting origin.' }
function Check-Exit { if ($LASTEXITCODE -ne 0) { throw 'Preview deployment stopped; inspect the command output.' } }
# Dedicated preview: live has unpinned rewrites and must not be changed to pin it.
# Existing secret versions are referenced, never copied or printed.
$previewEnv = "DATABASE_PROVIDER=firestore,FIREBASE_PROJECT_ID=agroconecta-2026,FIREBASE_STORAGE_BUCKET=agroconecta-2026-private-media,AUTH_COOKIE_NAME=__session,WEB_ORIGIN=$PreviewOrigin,SMTP_HOST=smtp-relay.brevo.com,SMTP_PORT=587,SMTP_FROM=developercukiti@gmail.com"
gcloud run deploy agroconecta-b8-review --image=$Image --region=us-east1 --project=agroconecta-2026 --allow-unauthenticated --service-account=agroconecta-runtime@agroconecta-2026.iam.gserviceaccount.com --port=8080 --memory=1Gi --cpu=1 --min=0 --max=1 --concurrency=8 --timeout=60 --no-cpu-throttling "--update-env-vars=$previewEnv" --update-secrets='AUTH_CSRF_SECRET=agroconecta-csrf:latest,SMTP_USER=agroconecta-smtp-user:2,SMTP_PASSWORD=agroconecta-smtp-password:1' --format='value(status.latestReadyRevisionName)'
Check-Exit
# pinTag binds this preview to the new revision instead of the production route.
npx firebase hosting:channel:deploy b8-review --config firebase.preview.json --project agroconecta-2026 --expires 7d --non-interactive
Check-Exit
