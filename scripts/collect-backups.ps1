$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path $PSScriptRoot
$taskOps = Join-Path $env:USERPROFILE '.marketnear\ops'
$taskTarget = Join-Path $env:USERPROFILE 'OneDrive\MarketNear-Backups'
$taskRemote = 'srv-dc9ga2ei0phs73akd0e0@ssh.oregon.render.com'
$taskOptions = @('-i', (Join-Path $taskOps 'render_ed25519'), '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'StrictHostKeyChecking=yes', '-o', ('UserKnownHostsFile=' + (Join-Path $taskOps 'known_hosts')))
$taskPattern = '^marketnear-[a-zA-Z0-9-]+\.mnbackup$'
New-Item -ItemType Directory -Path $taskTarget -Force | Out-Null
try {
    $taskStatusRaw = & ssh @taskOptions $taskRemote 'cat /var/data/marketnear/backups/status.json'
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo leer el respaldo remoto. Revisar la clave SSH.' }
    $taskStatus = $taskStatusRaw | ConvertFrom-Json
    if ([DateTimeOffset]::Parse($taskStatus.completedAt) -lt [DateTimeOffset]::UtcNow.AddHours(-30)) { throw 'El respaldo remoto tiene más de 30 horas.' }
    $taskNames = @(& ssh @taskOptions $taskRemote 'ls -1 /var/data/marketnear/backups/*.mnbackup' | ForEach-Object { [IO.Path]::GetFileName($_) })
    if ($LASTEXITCODE -ne 0 -or $taskNames.Count -eq 0) { throw 'No hay copias remotas disponibles.' }
    foreach ($taskName in $taskNames) {
        if ($taskName -notmatch $taskPattern) { throw 'Nombre remoto inválido.' }
        $taskLocal = Join-Path $taskTarget $taskName
        $taskHashLine = & ssh @taskOptions $taskRemote ('sha256sum /var/data/marketnear/backups/' + $taskName)
        if ($LASTEXITCODE -ne 0 -or $taskHashLine -notmatch '^([a-f0-9]{64})\s') { throw 'Hash remoto inválido.' }
        $taskExpected = $Matches[1]
        if (Test-Path -LiteralPath $taskLocal) {
            if ((Get-FileHash -LiteralPath $taskLocal -Algorithm SHA256).Hash.ToLowerInvariant() -ne $taskExpected) { throw 'Una copia local existente no coincide; se conserva para investigar.' }
            continue
        }
        & scp -s @taskOptions ($taskRemote + ':/var/data/marketnear/backups/' + $taskName) ($taskLocal + '.partial')
        if ($LASTEXITCODE -ne 0) { throw 'Falló la descarga cifrada.' }
        if ((Get-FileHash -LiteralPath ($taskLocal + '.partial') -Algorithm SHA256).Hash.ToLowerInvariant() -ne $taskExpected) { throw 'Integridad de transferencia rechazada.' }
        Move-Item -LiteralPath ($taskLocal + '.partial') -Destination $taskLocal
    }
    $taskCopies = @(Get-ChildItem -LiteralPath $taskTarget -File | Where-Object { $_.Name -match $taskPattern } | Sort-Object Name -Descending)
    foreach ($taskOld in ($taskCopies | Select-Object -Skip 30)) {
        if ($taskOld.DirectoryName -ne (Resolve-Path -LiteralPath $taskTarget).Path) { throw 'Retención fuera del destino.' }
        Remove-Item -LiteralPath $taskOld.FullName
    }
    [pscustomobject]@{ checkedAt = [DateTimeOffset]::UtcNow.ToString('o'); status = 'ok'; latest = $taskStatus.file; cloudSyncVerified = $false } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $taskTarget 'collector-status.json')
    Write-Output 'Copia externa a Render descargada y verificada. Comprobar sincronización de OneDrive por separado.'
} catch {
    [pscustomobject]@{ checkedAt = [DateTimeOffset]::UtcNow.ToString('o'); status = 'failed' } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $taskTarget 'collector-status.json')
    Write-Error 'Falló la copia externa de MarketNear. Revisar SSH, Internet, estado remoto y espacio; no se muestran credenciales.'
    exit 1
}
