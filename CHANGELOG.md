## 1.1.0 — Motion Design

- Counter KPI 450ms, SVG progress ring 500ms, counter sản lượng 320ms; giá trị thật và tự lưu vẫn cập nhật ngay.
- Phản hồi nhấn với spring, tab fade và active indicator, sheet spring/backdrop fade, dialog fade/scale, chuyển tiếp danh sách theo ID.
- Dấu tích và haptic khi vừa đạt mốc; phản hồi chấm công chỉ sau API xác nhận. Không phát lại mốc khi khôi phục hoặc đổi nguồn giờ.
- Tùy chọn motion tương thích Settings cũ, luôn ưu tiên Reduce Motion của hệ điều hành.
- Tách đồng hồ khỏi màn Chấm công và giới hạn subscription của root; không gọi storage/API theo frame.
- Reanimated 4.7.1 và Worklets 0.13.0 được khai báo trực tiếp theo Expo SDK 58; không nâng framework.
- VersionCode 2, giữ package/signing key và schema sản lượng theo ngày.

## Cập nhật mốc KPI mặc định

- Bộ mốc mới: 80%, 100%, 110%, 130%, 150%, 180%, 210%.
- Tự cập nhật bộ mặc định cũ khi tải Settings; giữ bộ mốc tự chỉnh.

## Cập nhật lưu theo ngày

- Zustand + AsyncStorage tự lưu và khôi phục sản lượng/giờ trong ngày; tự đặt lại khi đổi ngày.
- Quy tắc này thay thế cơ chế RAM của bản đầu.

# Changelog

## 1.0.0 — 03/12/2026

- Tạo ứng dụng Android My KPI với ba tab, giao diện tiếng Việt sáng/tối.
- Engine KPI thuần, CRUD ba loại sản lượng, khấu trừ Mix Chẵn và gợi ý mốc.
- Sản lượng tự lưu ngày hiện tại; cấu hình AsyncStorage; token Android SecureStore.
- API Apps Script có xác thực, adapter Ngay_cong V12.12, schema dự phòng và công cụ chuẩn bị bản vá Web App.
- Unit/component/integration test, smoke test giao diện và cấu hình build APK/AAB.
