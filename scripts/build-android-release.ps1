$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path $PSScriptRoot
$taskKeyDirectory = Join-Path $env:USERPROFILE '.marketnear\android'
$taskKeyFile = Join-Path $taskKeyDirectory 'marketnear-release.jks'
$taskPasswordFile = Join-Path $taskKeyDirectory 'password.dpapi'
$taskJava = if ($env:MARKETNEAR_JAVA_HOME) { $env:MARKETNEAR_JAVA_HOME } else { Join-Path $env:USERPROFILE '.jdks\ms-17.0.18' }
if (-not (Test-Path -LiteralPath "$taskJava\bin\keytool.exe")) { throw 'JDK 17 no disponible. Define MARKETNEAR_JAVA_HOME.' }
New-Item -ItemType Directory -Path $taskKeyDirectory -Force | Out-Null
& icacls.exe $taskKeyDirectory /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'No se pudo proteger el directorio de firma.' }
if (-not (Test-Path -LiteralPath $taskKeyFile)) {
    if (Test-Path -LiteralPath $taskPasswordFile) { throw 'Falta la clave existente. Restaurarla; no generar otra firma.' }
    $taskBytes = New-Object byte[] 32
    $taskRandom = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $taskRandom.GetBytes($taskBytes) } finally { $taskRandom.Dispose() }
    $taskPassword = -join ($taskBytes | ForEach-Object { $_.ToString('x2') })
    $env:MARKETNEAR_STORE_PASSWORD = $taskPassword
    $env:MARKETNEAR_KEY_PASSWORD = $taskPassword
    & "$taskJava\bin\keytool.exe" -genkeypair -keystore $taskKeyFile -storepass:env MARKETNEAR_STORE_PASSWORD -keypass:env MARKETNEAR_KEY_PASSWORD -alias marketnear -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=MarketNear, OU=Android, O=MarketNear, C=MX'
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear la firma.' }
    ConvertTo-SecureString $taskPassword -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $taskPasswordFile
}
try {
    if (-not (Test-Path -LiteralPath $taskPasswordFile)) { throw 'Falta la contraseña protegida de la firma.' }
    $taskSecure = Get-Content -LiteralPath $taskPasswordFile | ConvertTo-SecureString
    $taskCredential = New-Object System.Net.NetworkCredential('', $taskSecure)
    $env:MARKETNEAR_STORE_PASSWORD = $taskCredential.Password
    $env:MARKETNEAR_KEY_PASSWORD = $taskCredential.Password
    $env:MARKETNEAR_KEYSTORE = $taskKeyFile
    $env:MARKETNEAR_KEY_ALIAS = 'marketnear'
    $env:JAVA_HOME = $taskJava
    $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
    $env:EXPO_PUBLIC_API_URL = 'https://marketnear.onrender.com'
    $env:MARKETNEAR_ANDROID_TEST = '0'
    $env:NODE_ENV = 'production'
    $env:CI = '1'
    Push-Location (Join-Path $taskRoot 'apps\android\android')
    try {
        & .\gradlew.bat :app:assembleRelease --init-script (Join-Path $taskRoot 'deploy\android-signing.gradle') '-PreactNativeArchitectures=armeabi-v7a,arm64-v8a' --console=plain --no-daemon
        if ($LASTEXITCODE -ne 0) { throw 'Compilación Android fallida.' }
    } finally { Pop-Location }
    $taskOutput = Join-Path $taskRoot 'outputs'
    New-Item -ItemType Directory -Path $taskOutput -Force | Out-Null
    $taskConfig = Get-Content -LiteralPath (Join-Path $taskRoot 'apps\android\build-config.cjs') -Raw
    if ($taskConfig -notmatch "version: '([0-9]+\.[0-9]+\.[0-9]+)'") { throw 'Versión Android inválida.' }
    $taskApk = Join-Path $taskOutput ('MarketNear-Android-' + $Matches[1] + '.apk')
    Copy-Item -LiteralPath (Join-Path $taskRoot 'apps\android\android\app\build\outputs\apk\release\app-release.apk') -Destination $taskApk
    Get-FileHash -LiteralPath $taskApk -Algorithm SHA256 | Select-Object Hash, Path
} finally {
    Remove-Item Env:MARKETNEAR_STORE_PASSWORD,Env:MARKETNEAR_KEY_PASSWORD -ErrorAction SilentlyContinue
    $taskPassword = $null
    $taskCredential = $null
}
