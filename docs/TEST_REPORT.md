# Motion Design 1.1.0 — cập nhật hiện tại

TypeScript và ESLint đạt. Unit/regression: 81/81 test, 9/9 suite đạt. Expo Doctor 20/20. Bổ sung kiểm tra định dạng counter, tăng/giảm/vượt 100%, OS Reduce Motion ưu tiên full, đổi motion không ghi đè sản lượng, defaultValue ổn định, mốc không rung khi mount/đổi nguồn giờ, press hủy và đổi giảm chuyển động trong lúc đóng form.

Kiểm tra web release: counter có giá trị trung gian khi tăng/giảm; giữ khi chuyển tab và khôi phục; chế độ giảm và OS override hiển thị trực tiếp; thay motion không sửa snapshot sản lượng; mock check-in/out chỉ thành công sau phản hồi; lỗi mạng không ghi thêm. Không ghi dữ liệu thử lên Sheets thật. Kiểm tra CRUD, Mix deduction, bàn phím mô phỏng và màn hình 320/360/430px trong ui-smoke vẫn đạt.

APK `artifacts/My-KPI-1.1.0.apk` đã build thành công: versionName 1.1.0, versionCode 2, package com.mykpi.android, 100.397.332 byte. SHA256 ở lần build đã xác minh: `e1186099ec1da4c3519d5ed10f338a7bf3ee8fd24fd6d3e919ea257da78dac13`. apksigner verify đạt và chứng chỉ trùng APK 1.0.0 trước nâng cấp; keystore không thay đổi. Đây là xác minh tệp/chữ ký, chưa phải kiểm tra cài đè trên thiết bị thật.

Đã kiểm chứng lại lệnh build không cần SkipPrebuild: script tái sử dụng project Android, nhận diện applicationId dùng nháy đơn/nháy kép và không tạo lại keystore. Ảnh QA màn hình nhỏ được chụp sau khi fade chuyển tab kết thúc. Hướng dẫn build/cài bằng tệp hoặc adb nằm trong BUILD_GUIDE.md.

Chưa thử cài đè, bàn phím/haptic native, thiết bị Android yếu hoặc đo FPS/dropped frames: adb devices không có thiết bị. Không coi unit mocks hoặc web headless là benchmark Android. Các báo cáo 1.0.0 dưới đây là lịch sử, không phải hash APK 1.1.0.

# Cập nhật mốc KPI mặc định

Đã đổi mốc thành 80%, 100%, 110%, 130%, 150%, 180%, 210%. TypeScript và ESLint đạt; 68/68 test, 8/8 suite đạt, gồm kiểm tra nâng cấp bộ mặc định cũ và giữ bộ mốc tự chỉnh. APK mới build thành công trong 1 phút 26 giây, xác minh chữ ký đạt: `artifacts/My-KPI-1.0.0.apk`. SHA256: `a9a3069bd658ee406bdc5614fb7d261ceac1673fef2e4339e37eb69d9d40ab4a`. Mã nguồn thay đổi: `eec84f3`. Chưa kiểm tra cài/chạy APK trên thiết bị thật.

# Cập nhật nghiệm thu lưu theo ngày

Yêu cầu mới thay thế mọi khẳng định sản lượng chỉ ở RAM trong báo cáo lịch sử bên dưới. Đã chạy 66 test / 8 suite đạt, TypeScript và ESLint đạt. Kiểm thử bổ sung: khôi phục ba loại và giờ, ghi liên tiếp, reset, ngày mới khi mở/đóng, thêm sau 00:00, JSON hỏng, lỗi ghi và thử lại, lỗi đọc chặn hydration. Chuyển tab giữ state. Xem DAILY_STORAGE.md cho tiêu chí nghiệm thu mới.

Force-stop, reboot, Android giải phóng tiến trình chưa thử trên thiết bị thật. Không đồng nhất mô phỏng tái tạo state với nghiệm thu Android.

APK hỗ trợ lưu theo ngày đã build thành công (Gradle 2 phút 5 giây, 682 task), tại `artifacts/My-KPI-1.0.0.apk`. SHA256: `a7a38bb6aa8a51d867eb3cd55afb4aaa922f19d866c0cd8b6e976944977c1b4e`. Mã nguồn tương ứng cập nhật `c0d66c5`. Kiểm tra UI Chrome đạt, bao gồm reload giữ sản lượng cùng ngày, CRUD, chuyển tab, theme, offline và màn hình nhỏ. TypeScript/ESLint đạt; 66/66 test đạt. APK cài thử ký debug; chưa cài/chạy trên Android thật.

# Báo cáo kiểm thử — 03/12/2026

## Đã chạy

| Kiểm tra | Kết quả |
|---|---|
| TypeScript strict | Đạt |
| ESLint, không cho warning | Đạt |
| Jest + React Native Testing Library | 66/66 test, 8/8 suite đạt |
| Công thức KPI và chấm công | 100% lines trong engine tính toán được bao phủ |
| Expo Doctor | 20/20 kiểm tra đạt |
| Expo install --check | Dependency native tương thích SDK 58 |
| Export Android / Hermes | Thành công, có bundle thực trong artifacts/android-bundle |
| Export web | Thành công |
| Chrome smoke test 320/360/430px | Đạt; có kiểm tra offline, giờ nhập cập nhật ngay, mốc KPI và form tại chiều cao 380px |
| Build APK local | Thành công; bản cuối Gradle BUILD SUCCESSFUL, 682 task, 67 executed / 615 up-to-date |
| Kiểm tra APK | apksigner verify đạt; đúng package/version, có Hermes bundle và bốn ABI |

Jest kiểm thử: sản lượng 0; 99/240 trong một giờ; 792/1.920 trong 8 giờ; 56 Mix Chẵn ~99,47%; nhiều loại và KPI >100%; thay giờ/định mức; đầu vào sai; khấu trừ 2.000→1.700 và sửa/xóa; Units âm; gợi ý và sai số floating point; làm tròn 30 phút; múi giờ; trừ nghỉ; ca qua ngày có ngày rõ ràng; check-out/nghỉ sai; CRUD/store t? l?u theo ng?y; khởi tạo store mới; persistence cấu hình; cấu hình hỏng; component nhập liệu và chống nhấn trùng; chuyển KPI sang giờ công xác minh; xác thực/timeouts/offline của API.

Backend chạy trong mô phỏng Apps Script/Google Sheets: xác thực cả đọc/ghi, idempotency khi mất response, stale edit, thời gian server, kiểm tra schema/công thức, ngày trùng, ngày nghỉ, giữ ID/ngày/ghi chú legacy và hỗ trợ nghỉ khác 60 phút. Các test này không gọi Google Sheets thực.

Chrome smoke test kiểm tra thêm/sửa/xóa trên UI thật, giữ dữ liệu qua tab, ví dụ khấu trừ, khôi phục sản lượng và giờ sau reload, cấu hình vẫn lưu, theme, trạng thái chưa kết nối, không tràn ngang tại 320/360/430px. Đã kiểm tra nhập giờ cập nhật KPI ngay, giờ rỗng ẩn KPI, thêm/sửa/xóa mốc, sửa mốc sau khi xóa mốc khác, và tính KPI khi trình duyệt offline. Form ở viewport 360×380 vẫn cuộn tới được nút xác nhận; đây là mô phỏng không gian bàn phím, chưa thay kiểm thử bàn phím Android. Ảnh chụp nằm ở artifacts/screenshots trên máy triển khai; không đưa dữ liệu test vào ứng dụng.

## Chưa xác minh thực tế

- Apps Script deployment và Google Sheets thật: cần chủ tài khoản triển khai API, kiểm tra tiêu đề thực, cấu hình URL/token trong ứng dụng.
- Android emulator/điện thoại: `adb devices` hiện không có thiết bị. Bàn phím Android, gesture, haptic, SecureStore/Keystore và cài/chạy APK cần kiểm tra trên Android.
- EAS cloud build, signing key production và phát hành cửa hàng: chưa thực hiện.
- Dữ liệu chấm công qua đêm cũ: cần chủ sheet xác nhận ngày kết thúc, không tự di trú.

`npm audit` hiện báo 20 cảnh báo mức moderate trong dependency tooling glob/minimatch và các package phụ thuộc. Không dùng `audit fix --force` vì đề xuất hạ Expo sang SDK 52 sẽ phá bộ dependency. Đây là giới hạn đã ghi nhận của bộ công cụ hiện tại, cần đánh giá bản vá upstream khi cập nhật; không coi Doctor là kiểm tra bảo mật.

## APK bản RAM cũ (đã được thay thế bởi yêu cầu lưu theo ngày)

- Tệp thật trên máy triển khai: `artifacts/My-KPI-1.0.0.apk`, 102.009.788 byte (~102 MB).
- SHA256: `ff643256512e220f9a53c5206211555e6a0861590bdafc483bea94d31f1f3aa2`.
- Package `com.mykpi.android`, versionName 1.0.0, versionCode 1; minSdk 24, targetSdk 36, compileSdk 37.
- ABI: arm64-v8a, armeabi-v7a, x86, x86_64. Đã xác nhận `assets/index.android.bundle` trong APK.
- `apksigner verify --print-certs` thành công; bản cài thử ký Android Debug. Chưa tạo khóa production riêng hoặc AAB trên EAS.
- Đã kiểm tra permissions từ APK: Internet, trạng thái mạng/Wi-Fi, rung và permission receiver nội bộ do AndroidX sinh. Không có camera, vị trí, microphone, bộ nhớ ngoài, overlay hoặc biometric.
- Source của APK cũ: commit `423cf16`. Không dùng APK này để nghiệm thu cơ chế lưu theo ngày mới.

Lần build đầu lỗi Ninja 1.10.2 với đường dẫn C++ dài trên Windows. Đã nâng Ninja lên 1.13.2 có kiểm tra SHA256 trong SDK riêng `.tools`, build lại thành công và đóng gói lần cuối sau các sửa UI/API. Không sửa cấu hình hệ thống LongPathsEnabled (máy đã bật).

APK và logs ở máy cục bộ, được gitignore; mã nguồn và báo cáo được đẩy lên GitHub. Chưa upload APK lên GitHub Releases. Chỉ đánh dấu build/kiểm tra tệp APK đạt; chưa đánh dấu tích hợp Sheets hay cài/chạy trên thiết bị Android đạt.
