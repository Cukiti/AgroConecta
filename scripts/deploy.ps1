$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$projectId = 'agroconecta-2026'
$imageTag = 'us-east1-docker.pkg.dev/agroconecta-2026/agroconecta/app:' + (Get-Date -Format 'yyyyMMddHHmmss')
function Check-Exit { if ($LASTEXITCODE -ne 0) { throw 'Deployment stopped; inspect the command output.' } }
gcloud builds submit --tag $imageTag --project=$projectId
Check-Exit
# Preserve SMTP and other operator configuration added after the initial deployment.
gcloud run deploy agroconecta --image=$imageTag --region=us-east1 --project=$projectId --service-account=agroconecta-runtime@agroconecta-2026.iam.gserviceaccount.com --allow-unauthenticated --port=8080 --memory=1Gi --cpu=1 --min=0 --max=1 --concurrency=8 --timeout=60 --no-cpu-throttling --update-env-vars='DATABASE_PROVIDER=firestore,FIREBASE_PROJECT_ID=agroconecta-2026,FIREBASE_STORAGE_BUCKET=agroconecta-2026-private-media,WEB_ORIGIN=https://agroconecta-2026.web.app,AUTH_COOKIE_NAME=__session' --update-secrets=AUTH_CSRF_SECRET=agroconecta-csrf:latest
Check-Exit
# A previous preview may have pinned live traffic to an older revision.
# This script is the explicit LIVE deployment path; preview uses deploy-preview.ps1.
gcloud run services update-traffic agroconecta --region=us-east1 --project=$projectId --to-latest
Check-Exit
npx firebase deploy --only 'hosting,firestore:rules,firestore:indexes' --project $projectId --non-interactive
Check-Exit
