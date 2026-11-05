# Real temporary Git, simulated cloud/HTTP/browser. No production operations.
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/delivery-common.ps1"
$actualTool = ${function:Invoke-Tool}
$implementation = $script:Root
$folder = Join-Path $implementation ('.local/delivery tests ' + [guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Force -Path $folder
$repoPath = Join-Path $folder 'working repo'
$remotePath = Join-Path $folder 'remote.git'
$script:Checks = [Collections.Generic.List[string]]::new()
$script:Calls = [Collections.Generic.List[string]]::new()
$script:Failure = ''
function Run-TestGit([string[]]$Arguments) {
    $old = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    $output = & git @Arguments 2>&1
    $code = $LASTEXITCODE; $ErrorActionPreference = $old
    if ($code -ne 0) { throw "Git test error: $output" }
    return ($output -join "`n")
}
function Check([bool]$Condition,[string]$Name) {
    if (!$Condition) { throw "FAILED: $Name" }
    $script:Checks.Add($Name)
}
function Must-Fail([scriptblock]$Action,[string]$Pattern,[string]$Name) {
    try { & $Action; throw 'Unexpected success' } catch {
        if ($_.Exception.Message -notmatch $Pattern) { throw }
        $script:Checks.Add($Name)
    }
}
function Invoke-Tool {
    param([string]$Name,[string[]]$Arguments,[switch]$AllowFailure)
    $script:Calls.Add($Name + ' ' + ($Arguments -join ' '))
    if ($Name -eq 'git') {
        if (($Arguments -join ' ') -eq 'remote get-url origin') { return 'https://github.com/Cukiti/AgroConecta.git' }
        return Run-TestGit $Arguments
    }
    if ($Name -eq 'node' -and $Arguments[0] -eq '-p') { return '24.11.0' }
    if ($Name -eq 'gh') {
        if ($Arguments[0] -eq 'run') {
            $sha = Run-TestGit @('rev-parse',"origin/$script:Branch")
            if ($script:Failure -eq 'ci') { $sha = 'wrong-sha' }
            $push = @{headSha=$sha;event='push';status='completed';conclusion='success';databaseId=101;createdAt='2026-11-05T12:00:00Z'}
            $pr = @{headSha=$sha;event='pull_request';status='completed';conclusion='failure';databaseId=102;createdAt='2026-11-05T12:01:00Z'}
            if ($script:Failure -eq 'ci-failed') { $push.conclusion='failure'; $pr.conclusion='success' }
            if ($script:Failure -eq 'ci-pending') { $push.status='in_progress'; $push.conclusion=''; $pr.conclusion='success' }
            return (ConvertTo-Json -InputObject @($pr,$push))
        }
        return 'ok'
    }
    if ($Name -eq 'gcloud') {
        if ($Arguments[0] -eq 'projects') { return 'agroconecta-2026' }
        if ($Arguments[0] -eq 'builds' -and $Arguments[1] -eq 'submit') {
            $snapshot = $Arguments[2]
            Check (!(Test-Path (Join-Path $snapshot 'local-only.txt'))) 'snapshot excludes local changes'
            Check ((Get-Content -Raw (Join-Path $snapshot 'source.txt')).Trim() -eq 'committed source') 'snapshot matches selected commit'
            return 'test-build'
        }
        if ($Arguments[0] -eq 'builds') {
            if ($script:Failure -eq 'build') { return '{"status":"FAILURE"}' }
            return ('{"status":"SUCCESS","results":{"images":[{"digest":"sha256:' + ('a'*64) + '"}]}}')
        }
        if ($Arguments[0] -eq 'run' -and $Arguments[1] -eq 'deploy') { return 'test-revision' }
        if ($Arguments[0] -eq 'run' -and $Arguments[1] -eq 'revisions') {
            $status='True'; if($script:Failure -eq 'ready'){$status='False'}
            return ('{"status":{"conditions":[{"type":"Ready","status":"'+$status+'"}]},"spec":{"containers":[{"image":"'+$script:Registry+'@sha256:'+('a'*64)+'"}]}}')
        }
        if ($Arguments[0] -eq 'run' -and $Arguments[1] -eq 'services' -and $Arguments[2] -eq 'describe') {
            return '{"status":{"latestReadyRevisionName":"previous","traffic":[{"revisionName":"previous","percent":100}]},"spec":{"template":{"spec":{"containers":[{"image":"previous-image"}]}}}}'
        }
        return ''
    }
    if ($Name -eq 'node') { return '{"status":"success"}' }
    throw "Unexpected tool: $Name"
}
function Get-Firebase([string]$Snapshot) { return (Join-Path $Snapshot 'fake-firebase.js') }
function Get-FileHash { throw 'Get-FileHash is unavailable in this Windows PowerShell session' }
function Invoke-WebRequest { param($Uri,[switch]$UseBasicParsing,$TimeoutSec)
    if ($Uri -like '*.webp') {
        $bytes = if ($script:Failure -eq 'asset') { 1,2,4 } else { 1,2,3 }
        return @{StatusCode=200;Content=[byte[]]$bytes}
    }
    $script:Calls.Add('http ' + $Uri)
    $policy = if ($script:Failure -eq 'cache') { 's-maxage=31536000' } else { 'private, no-store' }
    return @{StatusCode=200;Content='AgroConecta';Headers=@{'Cache-Control'=$policy}}
}
function Start-Process { param($FilePath) $script:Calls.Add('open ' + $FilePath) }
function Start-Sleep {
    param($Seconds)
    if($script:Failure -eq 'ci'){ throw 'wrong SHA rejected' }
    if($script:Failure -eq 'ci-pending'){ throw 'waiting for push CI' }
}
$initialLocation = Get-Location
try {
    Check ($null -eq (& $actualTool git @('config','--get','delivery.test.missing') -AllowFailure)) 'optional native failure returns no false success output'
    $null = Run-TestGit @('init','--bare',$remotePath)
    $null = Run-TestGit @('init','-b',$script:Branch,$repoPath)
    Set-Location $repoPath; $script:Root = $repoPath
    $null = Run-TestGit @('config','user.name','Delivery test'); $null = Run-TestGit @('config','user.email','test@example.invalid')
    $null = Run-TestGit @('remote','add','origin',$remotePath)
    $null = New-Item -ItemType Directory -Force -Path 'apps/web/public/backgrounds'
    foreach($manifest in @('package.json','package-lock.json','apps/api/package.json','apps/web/package.json','packages/contracts/package.json')) {
        $full=Join-Path $repoPath $manifest
        $null=New-Item -ItemType Directory -Force -Path (Split-Path $full -Parent)
        '{}' | Set-Content -LiteralPath $full
    }
    [IO.File]::WriteAllBytes((Join-Path $repoPath 'apps/web/public/backgrounds/test.webp'),[byte[]](1,2,3))
    'initial' | Set-Content source.txt; 'generated initial' | Set-Content apps/web/next-env.d.ts
    ".local/`n*.log" | Set-Content .gitignore
    '{"hosting":{"public":"hosting","rewrites":[{"source":"**","run":{"serviceId":"agroconecta","region":"us-east1"}}]}}' | Set-Content firebase.json
    $null = Run-TestGit @('add','.'); $null = Run-TestGit @('commit','-m','initial'); $null = Run-TestGit @('push','-u','origin',$script:Branch)
    'committed source' | Set-Content source.txt; 'generated local edit' | Set-Content apps/web/next-env.d.ts
    'new' | Set-Content 'with spaces.txt'
    $null = Run-TestGit @('add','apps/web/next-env.d.ts')
    Publish-GitHub 'integration commit'
    Check ((Run-TestGit @('show','HEAD:source.txt')).Trim() -eq 'committed source') 'commit and push changes'
    Check ((Run-TestGit @('show','HEAD:apps/web/next-env.d.ts')).Trim() -eq 'generated initial') 'generated staged file excluded'
    Check ((Get-Content -Raw apps/web/next-env.d.ts).Trim() -eq 'generated local edit') 'local generated change preserved'
    $sha = Run-TestGit @('rev-parse','HEAD'); Publish-GitHub
    Check ((Run-TestGit @('rev-parse','HEAD')) -eq $sha) 'no empty commit'
    $null = Run-TestGit @('rm','with spaces.txt'); Publish-GitHub
    Check (!(Run-TestGit @('ls-tree','--name-only','HEAD','with spaces.txt'))) 'deletion published'
    'pending' | Set-Content pending.txt
    $null = Run-TestGit @('add','pending.txt'); $null = Run-TestGit @('commit','-m','pending'); Publish-GitHub
    Check ((Run-TestGit @('rev-parse','HEAD')) -eq (Run-TestGit @('rev-parse',"origin/$script:Branch"))) 'pending commit pushed'
    'private' | Set-Content .env
    Must-Fail { Publish-GitHub } 'Archivo privado' 'private filename blocked'
    Remove-Item -LiteralPath (Join-Path $repoPath '.env')
    ('-----BEGIN ' + 'PRIVATE KEY-----') | Set-Content leaked.txt
    Must-Fail { Publish-GitHub } 'Posible credencial' 'private key content blocked'
    Remove-Item -LiteralPath (Join-Path $repoPath 'leaked.txt')
    'not committed' | Set-Content local-only.txt
    $script:Calls.Clear(); Publish-Principal
    $joined=$script:Calls -join "`n"
    Check ($joined -match 'run deploy.*--no-traffic') 'revision starts without traffic'
    Check ($joined.IndexOf('run revisions describe') -lt $joined.IndexOf('run services update-traffic')) 'ready check precedes traffic'
    Check ($joined -match '--to-revisions=agroconecta-click-' -and $joined -notmatch '--to-latest') 'exact revision receives traffic'
    Check ($joined -notmatch 'firestore:|storage:|--update-secrets') 'rules and secrets untouched'
    Check ($joined -match '--only hosting' -and $joined -match 'open https://agroconecta-2026.web.app') 'hosting and browser on success'
    Check ($script:Calls -contains 'http https://agroconecta-2026.web.app/') 'public verification uses canonical URL'
    $script:Failure='cache'; $script:Calls.Clear()
    Must-Fail { Publish-Principal } 'sigue en cache' 'cached public home does not report success'
    Check (!@($script:Calls | Where-Object {$_ -like 'open *'}).Count) 'browser opens only after verification'
    $script:Failure='asset'; $script:Calls.Clear()
    Must-Fail { Publish-Principal } 'no coincide con la entrega' 'modified WebP fails SHA256 verification'
    Check (!@($script:Calls | Where-Object {$_ -like 'open *'}).Count) 'browser stays closed on WebP mismatch'
    $script:Failure=''
    $script:Calls.Clear(); Prepare-Access
    Check (@($script:Calls | Where-Object {$_ -eq 'gh auth setup-git --hostname github.com'}).Count -eq 1) 'Git credential helper configured through official CLI'
    Check (@($script:Calls | Where-Object {$_ -eq 'gcloud auth login'}).Count -eq 1) 'Google login requested when no active account'
    Check (@($script:Calls | Where-Object {$_ -match '^node .* login$'}).Count -eq 1) 'Firebase login requested when no account'
    foreach($failure in @('ci','ci-failed','ci-pending','build','ready')) {
        $script:Failure=$failure; $script:Calls.Clear()
        Must-Fail { Publish-Principal } 'wrong SHA|CI 101: failure|waiting for push CI|Cloud Build .*FAILURE|no esta lista' ('stops on ' + $failure)
        Check (!@($script:Calls | Where-Object {$_ -match 'run services update-traffic'}).Count) ('no traffic on ' + $failure)
    }
    $script:Failure=''
    $other=Join-Path $folder 'other repo'; $null = Run-TestGit @('clone',$remotePath,$other)
    $null = Run-TestGit @('-C',$other,'checkout',$script:Branch)
    $null = Run-TestGit @('-C',$other,'config','user.name','Other'); $null = Run-TestGit @('-C',$other,'config','user.email','other@example.invalid')
    'remote' | Set-Content (Join-Path $other 'remote.txt')
    $null = Run-TestGit @('-C',$other,'add','remote.txt'); $null = Run-TestGit @('-C',$other,'commit','-m','remote advance'); $null = Run-TestGit @('-C',$other,'push','origin',$script:Branch)
    Must-Fail { Publish-GitHub } 'remota avanzo' 'remote advance rejected'
    $sha | Set-Content -LiteralPath (Run-TestGit @('rev-parse','--git-path','MERGE_HEAD'))
    Must-Fail { Publish-GitHub } 'operacion Git' 'merge in progress rejected'
    foreach($name in @('Actualizar y desplegar a github.cmd','Actualizar pagina principal.cmd','Preparar accesos.cmd')) {
        $sandbox = Join-Path $folder ('launcher ' + [guid]::NewGuid().ToString('N'))
        $null = New-Item -ItemType Directory -Force -Path (Join-Path $sandbox 'scripts')
        Copy-Item -LiteralPath (Join-Path $implementation $name) -Destination $sandbox
        foreach($entry in @('publicar-github.ps1','publicar-principal.ps1','preparar-accesos.ps1')) {
            'Write-Output "LAUNCHER_STUB_OK"; exit 7' | Set-Content -LiteralPath (Join-Path $sandbox ('scripts/' + $entry))
        }
        $info = New-Object Diagnostics.ProcessStartInfo
        $info.FileName = 'cmd.exe'
        $info.Arguments = '/d /c ""' + (Join-Path $sandbox $name) + '""'
        $info.WorkingDirectory = $folder
        $info.UseShellExecute = $false
        $info.CreateNoWindow = $true
        $info.RedirectStandardInput = $true
        $info.RedirectStandardOutput = $true
        $info.RedirectStandardError = $true
        $proc = [Diagnostics.Process]::Start($info)
        $proc.StandardInput.WriteLine(' '); $proc.StandardInput.Close()
        $out = $proc.StandardOutput.ReadToEnd()
        $err = $proc.StandardError.ReadToEnd(); $proc.WaitForExit()
        Check ($proc.ExitCode -eq 7 -and $out -match 'LAUNCHER_STUB_OK' -and !$err) ('launcher handles spaces, another CWD, pause and exit code: ' + $name)
        $proc.Dispose()
    }
    $lockPath=Join-Path $folder 'operation.lock'
    $lock=[IO.File]::Open($lockPath,'OpenOrCreate','ReadWrite','None')
    try { Must-Fail { $second=[IO.File]::Open($lockPath,'OpenOrCreate','ReadWrite','None'); $second.Dispose() } 'being used|utilizado|otro proceso' 'concurrent file lock rejected' } finally { $lock.Dispose() }
    foreach($file in Get-ChildItem -LiteralPath (Join-Path $implementation 'scripts') -Filter '*.ps1') {
        $tokens=$null; $errors=$null
        $null = [Management.Automation.Language.Parser]::ParseFile($file.FullName,[ref]$tokens,[ref]$errors)
        Check (!$errors.Count) ('PowerShell parser: ' + $file.Name)
    }
    $script:Checks | ForEach-Object { Write-Host "PASS $_" }
    @{date=(Get-Date -Format o);status='passed';checks=@($script:Checks.ToArray());scope='Real temporary Git; mocked cloud/HTTP/browser. No real deployment.'} | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $implementation '.cru/evidence/t027-delivery.json') -Encoding utf8
} finally { Set-Location $initialLocation }
