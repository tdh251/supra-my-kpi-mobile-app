param([switch]$SkipPrebuild)
$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $workspace
$sdkPath = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { Join-Path $workspace '.tools\android-sdk' }
if (-not (Test-Path -LiteralPath (Join-Path $sdkPath 'platforms'))) { throw 'Thiếu Android SDK. Xem docs/BUILD_GUIDE.md.' }
$env:ANDROID_HOME = $sdkPath
if (-not $SkipPrebuild) { npx expo prebuild --platform android --no-install; if ($LASTEXITCODE -ne 0) { throw 'Expo prebuild thất bại.' } }
$localProperties = 'sdk.dir=' + $sdkPath.Replace('\', '/').Replace(':', '\:')
[IO.File]::WriteAllText((Join-Path $workspace 'android\local.properties'), $localProperties)
Push-Location android
try { .\gradlew.bat assembleRelease --no-daemon; if ($LASTEXITCODE -ne 0) { throw 'Gradle build thất bại.' } } finally { Pop-Location }
$apk = Join-Path $workspace 'android\app\build\outputs\apk\release\app-release.apk'
if (-not (Test-Path -LiteralPath $apk)) { throw 'Không tìm thấy APK sau khi build.' }
New-Item -ItemType Directory -Path artifacts -Force | Out-Null
Copy-Item -LiteralPath $apk -Destination 'artifacts\My-KPI-1.0.0.apk'
Get-FileHash -LiteralPath 'artifacts\My-KPI-1.0.0.apk' -Algorithm SHA256
Write-Output 'APK preview dùng khóa debug của project Expo. Dùng EAS production với khóa riêng để phát hành.'
