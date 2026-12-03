# Báo cáo kiểm thử — 03/12/2026

## Đã chạy

| Kiểm tra | Kết quả |
|---|---|
| TypeScript strict | Đạt |
| ESLint, không cho warning | Đạt |
| Jest + React Native Testing Library | 59/59 test, 7/7 suite đạt |
| Công thức KPI và chấm công | 100% lines trong engine tính toán được bao phủ |
| Expo Doctor | 20/20 kiểm tra đạt |
| Expo install --check | Dependency native tương thích SDK 58 |
| Export Android / Hermes | Thành công, có bundle thực trong artifacts/android-bundle |
| Export web | Thành công |
| Chrome smoke test 320/360/430px | Đạt; có kiểm tra offline, giờ nhập cập nhật ngay, mốc KPI và form tại chiều cao 380px |
| Build APK local | Đã tạo APK sau khi nâng Ninja 1.10.2 → 1.13.2; đang xác minh bản đóng gói cuối |

Jest kiểm thử: sản lượng 0; 99/240 trong một giờ; 792/1.920 trong 8 giờ; 56 Mix Chẵn ~99,47%; nhiều loại và KPI >100%; thay giờ/định mức; đầu vào sai; khấu trừ 2.000→1.700 và sửa/xóa; Units âm; gợi ý và sai số floating point; làm tròn 30 phút; múi giờ; trừ nghỉ; ca qua ngày có ngày rõ ràng; check-out/nghỉ sai; CRUD/store RAM; khởi tạo store mới; persistence cấu hình; cấu hình hỏng; component nhập liệu và chống nhấn trùng; chuyển KPI sang giờ công xác minh; xác thực/timeouts/offline của API.

Backend chạy trong mô phỏng Apps Script/Google Sheets: xác thực cả đọc/ghi, idempotency khi mất response, stale edit, thời gian server, kiểm tra schema/công thức, ngày trùng, ngày nghỉ, giữ ID/ngày/ghi chú legacy và hỗ trợ nghỉ khác 60 phút. Các test này không gọi Google Sheets thực.

Chrome smoke test kiểm tra thêm/sửa/xóa trên UI thật, giữ dữ liệu qua tab, ví dụ khấu trừ, reset sản lượng sau reload, cấu hình vẫn lưu, theme, trạng thái chưa kết nối, không tràn ngang tại 320/360/430px. Đã kiểm tra nhập giờ cập nhật KPI ngay, giờ rỗng ẩn KPI, thêm/sửa/xóa mốc, sửa mốc sau khi xóa mốc khác, và tính KPI khi trình duyệt offline. Form ở viewport 360×380 vẫn cuộn tới được nút xác nhận; đây là mô phỏng không gian bàn phím, chưa thay kiểm thử bàn phím Android. Ảnh chụp nằm ở artifacts/screenshots trên máy triển khai; không đưa dữ liệu test vào ứng dụng.

## Chưa xác minh thực tế

- Apps Script deployment và Google Sheets thật: cần chủ tài khoản triển khai API, kiểm tra tiêu đề thực, cấu hình URL/token trong ứng dụng.
- Android emulator/điện thoại: `adb devices` hiện không có thiết bị. Bàn phím Android, gesture, haptic, SecureStore/Keystore và cài/chạy APK cần kiểm tra trên Android.
- EAS cloud build, signing key production và phát hành cửa hàng: chưa thực hiện.
- Dữ liệu chấm công qua đêm cũ: cần chủ sheet xác nhận ngày kết thúc, không tự di trú.

`npm audit` hiện báo 20 cảnh báo mức moderate trong dependency tooling glob/minimatch và các package phụ thuộc. Không dùng `audit fix --force` vì đề xuất hạ Expo sang SDK 52 sẽ phá bộ dependency. Đây là giới hạn đã ghi nhận của bộ công cụ hiện tại, cần đánh giá bản vá upstream khi cập nhật; không coi Doctor là kiểm tra bảo mật.

Không đánh dấu tích hợp Sheets hoặc APK đạt chỉ từ kiểm thử mô phỏng/bundle JavaScript. Kết quả build cuối sẽ được cập nhật sau khi Gradle kết thúc.
