# Shared Windows PowerShell 5.1 / PowerShell 7 implementation. No secrets in logs.
$ErrorActionPreference = 'Stop'
$script:Root = Split-Path $PSScriptRoot -Parent
$script:Repo = 'Cukiti/AgroConecta'
$script:Branch = 'feature/entrega-sprint-1'
$script:Project = 'agroconecta-2026'
$script:Region = 'us-east1'
$script:Url = 'https://agroconecta-2026.web.app'
$script:Registry = 'us-east1-docker.pkg.dev/agroconecta-2026/agroconecta/app'

function Invoke-Tool {
    param([string]$Name, [string[]]$Arguments, [switch]$AllowFailure)
    $output = & $Name @Arguments
    $code = $LASTEXITCODE
    if ($code -ne 0) {
        if ($AllowFailure) { return $null }
        throw "$Name fallo (codigo $code). Revisa el mensaje anterior; si falta acceso, ejecuta Preparar accesos.cmd."
    }
    return ($output -join "`n")
}
function Write-Step([string]$Message) {
    Write-Host "`n$Message" -ForegroundColor Cyan
    if ($script:Log) { Add-Content -LiteralPath $script:Log -Value ((Get-Date -Format o) + ' ' + $Message) }
}
function Require-Tool([string]$Name, [string]$InstallUrl) {
    if (!(Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "Falta $Name. Instala desde $InstallUrl y vuelve a abrir el lanzador."
    }
}
function Assert-Repository {
    $root = Invoke-Tool git @('rev-parse','--show-toplevel')
    if ([IO.Path]::GetFullPath($root) -ne [IO.Path]::GetFullPath($script:Root)) { throw 'Abre el lanzador desde el repositorio AgroConecta.' }
    $remote = Invoke-Tool git @('remote','get-url','origin')
    if ($remote -notmatch '^(https://github\.com/|git@github\.com:)Cukiti/AgroConecta(?:\.git)?$') { throw 'origin no es Cukiti/AgroConecta. No se modifico el destino.' }
    if ((Invoke-Tool git @('branch','--show-current')) -ne $script:Branch) { throw "Selecciona la rama $script:Branch antes de continuar." }
    if (Invoke-Tool git @('diff','--name-only','--diff-filter=U')) { throw 'Hay conflictos Git pendientes.' }
    foreach ($state in @('MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-merge','rebase-apply')) {
        $path = Invoke-Tool git @('rev-parse','--git-path',$state)
        if (Test-Path -LiteralPath $path) { throw "Hay una operacion Git en curso ($state)." }
    }
}
function Get-GitPaths([string[]]$Arguments) {
    $raw = Invoke-Tool git (@('-c','core.quotepath=false') + $Arguments + @('-z'))
    return @($raw.Split([char]0) | Where-Object { $_ -ne '' })
}
function Test-Generated([string]$Path) {
    return $Path -match '(^|/)(node_modules|\.next|dist|\.local|\.firebase)(/|$)|^apps/web/next-env\.d\.ts$|^apps/api/src/generated/|\.(log|tsbuildinfo)$'
}
function Assert-SafePath([string]$Path) {
    if ($Path -match '[\r\n]' -or $Path -match '(^|/)(\.env(?:\..*)?|.*credentials.*\.json|.*service-account.*\.json|id_rsa|id_ed25519)$|\.(pem|p12|pfx|key)$') {
        if ($Path -notmatch '(^|/)\.env(?:\.[^/]+)*\.example$') { throw "Archivo privado detectado: $Path. Excluyelo antes de publicar." }
    }
}
function Assert-SafeContent([string]$Path) {
    if (!(Test-Path -LiteralPath $Path -PathType Leaf)) { return }
    $bytes = [IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $Path))
    if ($bytes -contains 0) { return } # binary; do not log contents
    $content = [Text.Encoding]::UTF8.GetString($bytes)
    if ($content -match '-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}|"type"\s*:\s*"service_account"') {
        throw "Posible credencial en $Path. Revisa el archivo; el valor no se mostrara."
    }
}
function Assert-Node {
    $version = Invoke-Tool node @('-p','process.versions.node')
    $v = [version]$version
    if ($v.Major -ne 24 -or $v -lt [version]'24.11.0') { throw 'Instala Node.js 24.11 o posterior de la serie 24: https://nodejs.org/' }
}
function Assert-CloudAccess {
    $null = Invoke-Tool gcloud @('projects','describe',$script:Project,'--format=value(projectId)')
}
function Publish-GitHub([string]$Message) {
    Assert-Repository
    $null = Invoke-Tool gh @('auth','status')
    foreach ($key in @('user.name','user.email')) {
        if (!(Invoke-Tool git @('config','--get',$key) -AllowFailure)) { throw 'Falta identidad Git. Ejecuta Preparar accesos.' }
    }
    $null = Invoke-Tool git @('fetch','origin',$script:Branch)
    $base = Invoke-Tool git @('merge-base','HEAD',"origin/$script:Branch")
    $remote = Invoke-Tool git @('rev-parse',"origin/$script:Branch")
    if ($base -ne $remote) { throw 'La rama remota avanzo. Concilia los cambios antes de publicar; no se hizo merge ni force push.' }
    $paths = @(Get-GitPaths @('ls-files','--modified','--deleted','--others','--exclude-standard'))
    $staged = @(Get-GitPaths @('diff','--cached','--name-only'))
    $all = @($paths + $staged | Sort-Object -Unique)
    $safe = @()
    foreach ($path in $all) {
        if (Test-Generated $path) { continue }
        Assert-SafePath $path
        Assert-SafeContent (Join-Path $script:Root $path)
        $safe += $path
    }
    foreach ($path in $staged) {
        if (Test-Generated $path) { $null = Invoke-Tool git @('restore','--staged','--',$path) }
    }
    if ($safe.Count) {
        Write-Step ('Archivos a guardar: ' + ($safe -join ', '))
        foreach ($path in $safe) {
            # Already staged deletions no longer have a path in the index.
            if (!(Test-Path -LiteralPath $path) -and $staged -contains $path) { continue }
            $null = Invoke-Tool git @('--literal-pathspecs','add','-A','--',$path)
        }
    }
    if (Invoke-Tool git @('diff','--cached','--name-only')) {
        if (!$Message) { $Message = 'Actualizar AgroConecta ' + [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,'SA Western Standard Time').ToString('yyyy-MM-dd HH:mm:ss') }
        $null = Invoke-Tool git @('commit','-m',$Message)
    }
    $sha = Invoke-Tool git @('rev-parse','HEAD')
    if ($sha -ne $remote) {
        Write-Step "Subiendo commit $sha a GitHub..."
        $null = Invoke-Tool git @('push','origin',"HEAD:refs/heads/$script:Branch")
    } else { Write-Step 'GitHub ya esta actualizado; no hay commits nuevos.' }
    Write-Step "Codigo guardado: https://github.com/$script:Repo/commit/$sha"
    Write-Step 'Para publicar la web, ejecuta Actualizar pagina principal.cmd.'
}
function Wait-VerifiedCommit([string]$Sha) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $dispatched = $false
    $dispatchAfter = $null
    while ($timer.Elapsed.TotalMinutes -lt 25) {
        # Windows PowerShell returns a JSON array as one object. Assign it before filtering its members.
        $runs = ConvertFrom-Json (Invoke-Tool gh @('run','list','--repo',$script:Repo,'--workflow','ci.yml','--branch',$script:Branch,'--commit',$Sha,'--limit','50','--json','databaseId,headSha,status,conclusion,event,createdAt'))
        $runs = @($runs | Where-Object { $_.headSha -eq $Sha -and ($_.event -eq 'push' -or ($dispatched -and $_.event -eq 'workflow_dispatch' -and [datetime]$_.createdAt -ge $dispatchAfter)) })
        if ($runs.Count) {
            $run = $runs | Sort-Object createdAt -Descending | Select-Object -First 1
            if ($run.status -eq 'completed') {
                if ($run.conclusion -ne 'success') { throw "CI $($run.databaseId): $($run.conclusion). No se publicara. Revisa GitHub Actions." }
                Write-Step "CI aprobada para $Sha (run $($run.databaseId))."
                return
            }
        } elseif (!$dispatched -and $timer.Elapsed.TotalSeconds -ge 30) {
            $latest = Invoke-Tool git @('ls-remote','origin',"refs/heads/$script:Branch")
            if (($latest -split '\s+')[0] -ne $Sha) { throw 'La rama cambio mientras se esperaba CI. Vuelve a ejecutar para publicar la nueva version.' }
            Write-Step 'Sin ejecucion CI utilizable; solicitando Verify en GitHub...'
            $dispatchAfter = [datetime]::UtcNow.AddSeconds(-5)
            $null = Invoke-Tool gh @('workflow','run','ci.yml','--repo',$script:Repo,'--ref',$script:Branch)
            $dispatched = $true
        }
        Write-Host 'Esperando CI del commit elegido (Ctrl+C para cancelar)...'
        Start-Sleep -Seconds 10
    }
    throw 'CI no termino en 25 minutos. No se publico; consulta GitHub Actions y reintenta.'
}
function Get-Firebase([string]$Snapshot) {
    Assert-Node
    $cli = Join-Path $Snapshot 'node_modules/firebase-tools/lib/bin/firebase.js'
    if (!(Test-Path -LiteralPath $cli)) {
        Write-Step 'Preparando Firebase CLI desde package-lock.json...'
        Push-Location $Snapshot
        try { $null = Invoke-Tool npm @('ci','--ignore-scripts','--no-audit','--no-fund') } finally { Pop-Location }
    }
    if (!(Test-Path -LiteralPath $cli)) { throw 'No se pudo preparar Firebase CLI.' }
    return $cli
}
function Prepare-Access {
    Assert-Repository
    Assert-Node
    if (!(Invoke-Tool gh @('api','user','--jq','.login') -AllowFailure)) { $null = Invoke-Tool gh @('auth','login','--web','--hostname','github.com') }
    $null = Invoke-Tool gh @('api',"repos/$script:Repo",'--jq','.full_name')
    $null = Invoke-Tool gh @('auth','setup-git','--hostname','github.com')
    $accounts = Invoke-Tool gcloud @('auth','list','--filter=status:ACTIVE','--format=value(account)')
    if (!$accounts) { $null = Invoke-Tool gcloud @('auth','login') }
    try { Assert-CloudAccess } catch {
        Write-Step 'Renovando acceso de Google Cloud; elige la cuenta con acceso a AgroConecta...'
        $null = Invoke-Tool gcloud @('auth','login')
        Assert-CloudAccess
    }
    foreach ($key in @('user.name','user.email')) {
        if (!(Invoke-Tool git @('config','--get',$key) -AllowFailure)) {
            $value = Read-Host "Indica $key para tus commits"
            if (!$value.Trim()) { throw 'La identidad Git no puede quedar vacia.' }
            $null = Invoke-Tool git @('config','--local',$key,$value)
        }
    }
    # Isolated install, not npm ci in the working tree.
    $cache = Join-Path $script:Root '.local/deploy/firebase-tools'
    $null = New-Item -ItemType Directory -Force -Path $cache
    Copy-Item -LiteralPath (Join-Path $script:Root 'package.json') -Destination $cache
    Copy-Item -LiteralPath (Join-Path $script:Root 'package-lock.json') -Destination $cache
    # Workspaces require their package manifests for npm ci.
    foreach ($manifest in @('apps/api/package.json','apps/web/package.json','packages/contracts/package.json')) {
        $target = Join-Path $cache $manifest
        $null = New-Item -ItemType Directory -Force -Path (Split-Path $target -Parent)
        Copy-Item -LiteralPath (Join-Path $script:Root $manifest) -Destination $target
    }
    $cli = Get-Firebase $cache
    $login = Invoke-Tool node @($cli,'login:list','--json')
    $result = $login | ConvertFrom-Json
    if (!$result.result) { $null = Invoke-Tool node @($cli,'login') }
    try { $null = Invoke-Tool node @($cli,'hosting:sites:get',$script:Project,'--project',$script:Project,'--json') } catch {
        Write-Step 'Renovando acceso de Firebase...'
        $null = Invoke-Tool node @($cli,'login','--reauth')
        $null = Invoke-Tool node @($cli,'hosting:sites:get',$script:Project,'--project',$script:Project,'--json')
    }
    Write-Step 'Accesos listos. Guarda cambios con el lanzador GitHub y despues publica la pagina principal.'
}
function Assert-PublicRelease([string]$Snapshot) {
    Write-Step 'Comprobando pagina principal...'
    $response = Invoke-WebRequest -Uri ($script:Url + '/') -UseBasicParsing -TimeoutSec 90
    if ($response.StatusCode -ne 200 -or $response.Content -notmatch 'AgroConecta' -or $response.Headers['Cache-Control'] -notmatch '\bno-store\b') { throw 'La portada principal no paso la comprobacion HTTP o sigue en cache. Consulta el registro antes de reintentar.' }
    foreach ($asset in Get-ChildItem -LiteralPath (Join-Path $Snapshot 'apps/web/public/backgrounds') -File -Filter '*.webp' -ErrorAction SilentlyContinue) {
        $assetResponse = Invoke-WebRequest -Uri ($script:Url + '/backgrounds/' + $asset.Name) -UseBasicParsing -TimeoutSec 60
        $remoteBytes = $assetResponse.Content
        if ($assetResponse.StatusCode -ne 200 -or $remoteBytes -isnot [byte[]]) { throw 'Respuesta inesperada al comprobar recursos WebP.' }
        $hash = [Security.Cryptography.SHA256]::Create()
        try {
            $remoteHash = [BitConverter]::ToString($hash.ComputeHash($remoteBytes))
            $file = [IO.File]::OpenRead($asset.FullName)
            try { $localHash = [BitConverter]::ToString($hash.ComputeHash($file)) } finally { $file.Dispose() }
        } finally { $hash.Dispose() }
        if ($remoteHash -ne $localHash) { throw "El recurso $($asset.Name) no coincide con la entrega." }
    }
}

function Publish-Principal {
    Assert-Repository
    Assert-Node
    $null = Invoke-Tool gh @('auth','status')
    Assert-CloudAccess
    $null = Invoke-Tool git @('fetch','origin',$script:Branch)
    $sha = Invoke-Tool git @('rev-parse',"origin/$script:Branch")
    Write-Step "Publicando el commit remoto $sha en $script:Url"
    $localPaths = @(Get-GitPaths @('ls-files','--modified','--deleted','--others','--exclude-standard')) + @(Get-GitPaths @('diff','--cached','--name-only'))
    if ($localPaths | Where-Object { !(Test-Generated $_) }) { Write-Step 'AVISO: hay cambios locales. Solo se publicara el commit remoto indicado; para incluirlos usa primero el lanzador GitHub.' }
    Wait-VerifiedCommit $sha
    $job = Join-Path $script:Root ('.local/deploy/' + [guid]::NewGuid().ToString('N'))
    $snapshot = Join-Path $job 'source'
    $null = New-Item -ItemType Directory -Force -Path $snapshot
    $archive = Join-Path $job 'source.zip'
    $null = Invoke-Tool git @('archive','--format=zip',"--output=$archive",$sha)
    Expand-Archive -LiteralPath $archive -DestinationPath $snapshot
    foreach ($file in Get-ChildItem -LiteralPath $snapshot -Recurse -File -Force) {
        $relative = $file.FullName.Substring($snapshot.Length + 1).Replace('\','/')
        Assert-SafePath $relative
        Assert-SafeContent $file.FullName
    }
    # CLI is installed from the snapshot lockfile; it does not enter the cloud build.
    $cli = Get-Firebase $snapshot
    $null = Invoke-Tool node @($cli,'hosting:sites:get',$script:Project,'--project',$script:Project,'--json')
    $config = Get-Content -Raw -LiteralPath (Join-Path $snapshot 'firebase.json') | ConvertFrom-Json
    if ($config.hosting -is [array] -or $config.hosting.public -ne 'hosting' -or $config.hosting.rewrites.Count -ne 1 -or $config.hosting.rewrites[0].source -ne '**' -or $config.hosting.rewrites[0].run.serviceId -ne 'agroconecta' -or $config.hosting.rewrites[0].run.region -ne $script:Region) { throw 'El destino Hosting cambio. Revisa firebase.json antes de publicar.' }
    $before = Invoke-Tool gcloud @('run','services','describe','agroconecta',"--project=$script:Project", "--region=$script:Region",'--format=json')
    # Only retain revision/traffic/image; never dump environment or secret values.
    $service = $before | ConvertFrom-Json
    $previous = @{revision=$service.status.latestReadyRevisionName; traffic=$service.status.traffic; image=$service.spec.template.spec.containers[0].image}
    $previous | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $job 'previous.json')
    $suffix = 'click-' + $sha.Substring(0,7) + '-' + [guid]::NewGuid().ToString('N').Substring(0,8)
    Write-Step 'Construyendo imagen en Cloud Build...'
    $build = Invoke-Tool gcloud @('builds','submit',$snapshot,"--tag=$script:Registry`:$suffix", "--project=$script:Project",'--async','--format=value(id)')
    Write-Step "Cloud Build $build. Si cancelas, puede seguir activo; consultalo en Google Cloud."
    $timer = [Diagnostics.Stopwatch]::StartNew()
    do {
        $state = Invoke-Tool gcloud @('builds','describe',$build,"--project=$script:Project",'--format=json') | ConvertFrom-Json
        if ($state.status -in @('SUCCESS','FAILURE','CANCELLED','TIMEOUT','INTERNAL_ERROR','EXPIRED')) { break }
        if ($timer.Elapsed.TotalMinutes -ge 25) { throw "Tiempo agotado esperando Cloud Build $build; consulta su estado antes de reintentar." }
        Start-Sleep -Seconds 10
    } while ($true)
    if ($state.status -ne 'SUCCESS') { throw "Cloud Build $build termino $($state.status). No se cambia la web." }
    $digest = $state.results.images[0].digest
    if ($digest -notmatch '^sha256:[a-f0-9]{64}$') { throw 'Cloud Build no devolvio un digest valido.' }
    $image = $script:Registry + '@' + $digest
    $revision = 'agroconecta-' + $suffix
    Write-Step "Creando revision $revision sin trafico..."
    $null = Invoke-Tool gcloud @('run','deploy','agroconecta',"--image=$image", "--revision-suffix=$suffix",'--no-traffic',"--project=$script:Project", "--region=$script:Region", "--update-env-vars=WEB_ORIGIN=$script:Url,AUTH_COOKIE_NAME=__session",'--quiet','--format=value(status.latestReadyRevisionName)')
    $ready = Invoke-Tool gcloud @('run','revisions','describe',$revision,"--project=$script:Project", "--region=$script:Region",'--format=json') | ConvertFrom-Json
    if (!@($ready.status.conditions | Where-Object {$_.type -eq 'Ready' -and $_.status -eq 'True'}).Count -or $ready.spec.containers[0].image -ne $image) { throw "Revision $revision no esta lista con la imagen esperada. No se cambia trafico." }
    Write-Step "Activando revision $revision..."
    $null = Invoke-Tool gcloud @('run','services','update-traffic','agroconecta',"--to-revisions=$revision=100", "--project=$script:Project", "--region=$script:Region",'--quiet')
    # Explicit site avoids .firebaserc defaults. Only Hosting; never database rules.
    $config.hosting | Add-Member -NotePropertyName site -NotePropertyValue $script:Project -Force
    $null = $config.hosting.rewrites[0].run.PSObject.Properties.Remove('pinTag')
    $null = $config.hosting.rewrites[0].run.PSObject.Properties.Remove('tag')
    $hostingConfig = Join-Path $snapshot 'firebase.click.json'
    @{hosting=$config.hosting} | ConvertTo-Json -Depth 30 | Set-Content -LiteralPath $hostingConfig -Encoding UTF8
    Push-Location $snapshot
    try { $null = Invoke-Tool node @($cli,'deploy','--only','hosting','--config',$hostingConfig,'--project',$script:Project,'--non-interactive') } finally { Pop-Location }
    Assert-PublicRelease $snapshot
    @{sha=$sha; image=$image; revision=$revision; url=$script:Url; checked=(Get-Date -Format o)} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $job 'result.json')
    Write-Step "Pagina actualizada: $script:Url (commit $sha)."
    Start-Process $script:Url
}
function Invoke-Delivery([string]$Action, [string]$Message) {
    $lock = $null
    Push-Location $script:Root
    try {
        Require-Tool git 'https://git-scm.com/download/win'
        Require-Tool gh 'https://cli.github.com/'
        if ($Action -ne 'github') {
            Require-Tool gcloud 'https://cloud.google.com/sdk/docs/install'
            Require-Tool node 'https://nodejs.org/'
            Require-Tool npm 'https://nodejs.org/'
        }
        $folder = Join-Path $script:Root '.local/deploy'
        $null = New-Item -ItemType Directory -Force -Path $folder
        try { $lock = [IO.File]::Open((Join-Path $folder 'operation.lock'), 'OpenOrCreate', 'ReadWrite', 'None') } catch { throw 'Ya hay otro lanzador de entrega abierto. Espera a que termine.' }
        $script:Log = Join-Path $folder ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + $Action + '.log')
        Write-Step "AgroConecta: $Action"
        switch ($Action) {
            'github' { Publish-GitHub $Message }
            'principal' { Publish-Principal }
            'accesos' { Prepare-Access }
            default { throw 'Operacion desconocida.' }
        }
    } catch {
        Write-Host ("ERROR: " + $_.Exception.Message) -ForegroundColor Red
        Write-Host 'El proceso se detuvo. Una operacion remota ya iniciada puede continuar; revisa su estado antes de repetir.'
        if ($script:Log) { Write-Host "Registro de pasos: $script:Log" }
        throw
    } finally {
        if ($lock) { $lock.Dispose() }
        Pop-Location
    }
}
