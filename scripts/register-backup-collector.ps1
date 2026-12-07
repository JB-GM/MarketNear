$ErrorActionPreference = 'Stop'
$taskScript = Join-Path $PSScriptRoot 'collect-backups.ps1'
# Register only after a real download has succeeded.
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $taskScript
if ($LASTEXITCODE -ne 0) { throw 'El recolector debe descargar una copia válida antes de programarse.' }
$taskUser = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$taskName = 'MarketNear-Backups'
$taskExisting = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($taskExisting -and -not ($taskExisting.Actions.Arguments -like ('*' + $taskScript + '*'))) { throw 'Ya existe una tarea distinta con este nombre.' }
$taskAction = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $taskScript + '"')
$taskTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(5) -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration (New-TimeSpan -Days 3650)
$taskLogin = New-ScheduledTaskTrigger -AtLogOn -User $taskUser
$taskPrincipal = New-ScheduledTaskPrincipal -UserId $taskUser -LogonType Interactive -RunLevel Limited
$taskSettings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 15)
Register-ScheduledTask -TaskName $taskName -Action $taskAction -Trigger @($taskTrigger, $taskLogin) -Principal $taskPrincipal -Settings $taskSettings -Description 'Copia cifrada de MarketNear fuera de Render, verificada por SHA256. Requiere sesión e Internet.' -Force | Out-Null
Write-Output 'Recolector configurado cada hora y al iniciar sesión. OneDrive debe sincronizarse por separado.'
