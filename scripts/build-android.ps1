param([switch]$SkipPrebuild)
$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $workspace
$sdkPath = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { Join-Path $workspace '.tools\android-sdk' }
if (-not (Test-Path -LiteralPath (Join-Path $sdkPath 'platforms'))) { throw 'Thiếu Android SDK. Xem docs/BUILD_GUIDE.md.' }
$env:ANDROID_HOME = $sdkPath
$appConfig = (Get-Content -Encoding UTF8 -LiteralPath 'app.json' -Raw | ConvertFrom-Json).expo
if ($appConfig.android.package -ne 'com.mykpi.android') { throw 'Package phải giữ nguyên com.mykpi.android.' }
if ($appConfig.version -notmatch '^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$') { throw 'Phiên bản ứng dụng không hợp lệ.' }
if (-not (Test-Path -LiteralPath (Join-Path $workspace 'android\gradlew.bat'))) {
    if ($SkipPrebuild) { throw 'Chưa có project Android. Chạy npm run build:apk để khởi tạo lần đầu.' }
    npx expo prebuild --platform android --no-install
    if ($LASTEXITCODE -ne 0) { throw 'Expo prebuild thất bại.' }
} else {
    Write-Output 'Dùng project Android hiện có; giữ nguyên keystore và signing configuration.'
}
$gradlePath = Join-Path $workspace 'android\app\build.gradle'
$gradleBefore = [IO.File]::ReadAllText($gradlePath)
$nativePackage = [regex]::Match($gradleBefore, 'applicationId\s+[''"]([^''"]+)[''"]')
if (-not $nativePackage.Success -or $nativePackage.Groups[1].Value -ne $appConfig.android.package) { throw 'Package native khác app.json. Dừng để tránh build sai ứng dụng.' }
if ($appConfig.android.versionCode -lt 1 -or $appConfig.android.versionCode -gt 2100000000) { throw 'versionCode không hợp lệ.' }
if ($gradleBefore -notmatch '(?m)^\s*versionCode\s+\d+' -or $gradleBefore -notmatch '(?m)^\s*versionName\s+[''"][^''"]+[''"]') { throw 'Không nhận diện version trong build.gradle. Cần kiểm tra cấu hình native thủ công.' }
$gradleAfter = [regex]::Replace($gradleBefore, '(?m)^(\s*versionCode\s+)\d+', '${1}' + $appConfig.android.versionCode)
$gradleAfter = [regex]::Replace($gradleAfter, '(?m)^(\s*versionName\s+)[''"][^''"]+[''"]', '${1}"' + $appConfig.version + '"')
if ($gradleBefore -ne $gradleAfter) { [IO.File]::WriteAllText($gradlePath, $gradleAfter) }
$localProperties = 'sdk.dir=' + $sdkPath.Replace('\', '/').Replace(':', '\:')
[IO.File]::WriteAllText((Join-Path $workspace 'android\local.properties'), $localProperties)
Push-Location android
try { .\gradlew.bat assembleRelease --no-daemon; if ($LASTEXITCODE -ne 0) { throw 'Gradle build thất bại.' } } finally { Pop-Location }
$apk = Join-Path $workspace 'android\app\build\outputs\apk\release\app-release.apk'
if (-not (Test-Path -LiteralPath $apk)) { throw 'Không tìm thấy APK sau khi build.' }
New-Item -ItemType Directory -Path artifacts -Force | Out-Null
$appVersion = (Get-Content -Encoding UTF8 -LiteralPath 'app.json' -Raw | ConvertFrom-Json).expo.version
$artifactPath = Join-Path $workspace ("artifacts\My-KPI-" + $appVersion + '.apk')
Copy-Item -LiteralPath $apk -Destination $artifactPath
Get-FileHash -LiteralPath $artifactPath -Algorithm SHA256
Write-Output 'APK preview dùng khóa debug của project Expo. Dùng EAS production với khóa riêng để phát hành.'
