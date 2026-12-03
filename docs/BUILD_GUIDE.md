# Yêu cầu lưu trữ hiện tại

Bản build mới dùng Zustand + AsyncStorage, tự khôi phục sản lượng cùng ngày. Khi nghiệm thu cần cài APK mới, không dùng APK RAM của commit 423cf16. Cách build bên dưới giữ nguyên; xem TEST_REPORT cho kết quả và SHA256 tương ứng.

# Build Android

Package `com.mykpi.android`, phiên bản hiện tại 1.1.0 / versionCode 2. Expo SDK 58 cài bộ React Native 0.88.1, React 19.3.0. Không thay riêng phiên bản native mà bỏ qua kiểm tra tương thích SDK.

## Build nhanh trên máy hiện tại

Mở PowerShell trong thư mục dự án và chạy:

```powershell
cd D:\du-an-ca-nhan\my-kpi-mobile-app
npm run build:apk
```

Khi hiện **BUILD SUCCESSFUL**, APK nằm tại `artifacts/My-KPI-1.1.0.apk`. Máy hiện tại đã có dependencies, JDK và SDK. Nếu vừa clone dự án hoặc dependency chưa được cài, chạy `npm ci` trước; thiết lập SDK theo mục bên dưới nếu cần.

Script giữ project Android và keystore hiện có; chỉ khởi tạo prebuild khi chưa có `android/gradlew.bat`. Version/versionCode được đồng bộ từ app.json mà không sửa signing configuration. Không xóa thư mục android hoặc chạy prebuild --clean khi cần giữ khóa ký của bản đang dùng.

## Cài APK lên điện thoại

**Cách dùng tệp:** chép APK sang điện thoại bằng USB, mở bằng ứng dụng quản lý tệp, cho phép cài đặt khi Android yêu cầu và bấm Cài đặt/Cập nhật. Không cần gỡ My KPI cũ nếu chữ ký khớp.

**Cách dùng USB debugging:** bật Tùy chọn nhà phát triển và Gỡ lỗi USB trên điện thoại, kết nối USB và chấp nhận thông báo tin cậy máy tính. Sau đó chạy:

```powershell
$sdk = (Resolve-Path .tools/android-sdk).Path
& "$sdk/platform-tools/adb.exe" devices
& "$sdk/platform-tools/adb.exe" install -r artifacts/My-KPI-1.1.0.apk
```

Nếu hiện `unauthorized`, xác nhận quyền gỡ lỗi trên điện thoại. Nếu không có thiết bị, kiểm tra cáp, chế độ USB và driver. Nếu lỗi `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, cần đúng signing key cũ; không gỡ app để né lỗi vì có thể mất dữ liệu ngày hiện tại. Repo không chứa keystore: khi đổi máy build, cần sao lưu và khôi phục đúng khóa riêng trước khi tạo bản cập nhật.

## Build cục bộ trên Windows

Máy triển khai có Node 24.20.0, npm 11.19.0, Git 2.55 và JDK 25.0.4.1. Ban đầu không có ANDROID_HOME/SDK. Script bootstrap tải công cụ chính thức Google, xác minh checksum từ repository XML và chỉ giải nén vào `.tools/android-sdk` đã gitignore.

```powershell
npm ci
python scripts/bootstrap-android.py
$sdk = (Resolve-Path .tools/android-sdk).Path
& "$sdk/cmdline-tools/latest/bin/android.exe" --sdk="$sdk" sdk install platform-tools
& "$sdk/cmdline-tools/latest/bin/android.exe" --sdk="$sdk" sdk install platforms/android-37.0
& "$sdk/cmdline-tools/latest/bin/android.exe" --sdk="$sdk" sdk install build-tools/37.0.0
& "$sdk/cmdline-tools/latest/bin/android.exe" --sdk="$sdk" sdk install ndk/27.1.12297006
& "$sdk/cmdline-tools/latest/bin/android.exe" --sdk="$sdk" sdk install cmake/3.22.1
python scripts/bootstrap-ninja.py
npm run build:apk
```

Công cụ Android CLI mới dùng tên package dạng `/`; xem `android sdk list --all` nếu repository thay đổi. Nếu dùng SDK Android Studio sẵn có, đặt ANDROID_HOME trỏ đến SDK đó. Cần JDK tương thích Gradle wrapper của SDK; bản này sinh Gradle 9.4.1, chạy được với JDK 25. Không dùng tùy tiện JDK/Gradle khác phiên bản.

CMake 3.22.1 của Android SDK kèm Ninja 1.10.2 có thể lỗi `mkdir ... No such file or directory` khi đường dẫn C++ dài trên Windows. Script bootstrap-ninja nâng Ninja lên 1.13.2 đã kiểm tra SHA256, chỉ trong SDK `.tools` của dự án, giữ bản gốc. Với SDK ngoài dự án, tự cấu hình Ninja ≥1.12 và Windows LongPathsEnabled theo [hướng dẫn Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/building-on-windows/). Không sửa source thư viện để né lỗi build.

Script `build-android.ps1` chỉ prebuild khi chưa có project native, giữ project/khóa ký hiện có, ghi `android/local.properties` theo SDK máy hiện tại, chạy `assembleRelease`, kiểm tra APK tồn tại rồi sao chép đến `artifacts/My-KPI-<version>.apk` và in SHA256. Script có BOM UTF-8 để PowerShell 5.1 đọc đúng tiếng Việt.

APK local là bản cài thử được ký bằng debug key Expo sinh trong android/app, không cần Expo account. Đây không phải khóa phát hành riêng của chủ ứng dụng. Dùng EAS production/chữ ký riêng cho phát hành và sao lưu khóa đó. Tên release của Gradle không có nghĩa đã phát hành lên cửa hàng.

```powershell
# Xuất JavaScript/Hermes Android để kiểm tra trước build native:
npx expo export --platform android --output-dir artifacts/android-bundle
# Cài vào thiết bị được adb nhận diện:
& "$sdk/platform-tools/adb.exe" devices
& "$sdk/platform-tools/adb.exe" install -r artifacts/My-KPI-1.1.0.apk
```

Chỉ báo APK thành công khi có tệp thật; xem trạng thái thực tế trong TEST_REPORT. Máy chưa có emulator/device thì kiểm thử UI web không thay cho kiểm thử bàn phím, haptic, Keystore, gesture và cài/chạy Android thực.

## EAS

`eas.json` có preview tạo APK cài trực tiếp và production tạo AAB. Khi cần dùng cloud, đăng nhập tài khoản Expo của bạn và liên kết project:

```powershell
npx eas-cli login
npx eas-cli init
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform android --profile production
```

Kiểm tra quota/chi phí trong tài khoản trước khi chạy dịch vụ cloud. Không có tác vụ tự upload Google Play. Để cập nhật bản đã cài, giữ package, tăng versionCode và ký đúng khóa cũ.

## Tài liệu chính thức đã đối chiếu

- [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/)
- [Expo Router](https://docs.expo.dev/versions/latest/sdk/router/)
- [Apps Script Web Apps](https://developers.google.com/apps-script/guides/web)
- [LockService](https://developers.google.com/apps-script/reference/lock/lock-service)
