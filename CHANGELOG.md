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
