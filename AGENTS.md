# Quy tắc My KPI

Yêu cầu lưu theo ngày mới nhất thay thế cơ chế RAM trong Master Prompt cũ.
- Zustand + AsyncStorage giữ duy nhất DailyKpiData của ngày hiện tại; không lưu lịch sử ngày trước, không đồng bộ sản lượng lên máy chủ.
- Tự lưu thêm/sửa/xóa/giờ/reset bằng hàng đợi tuần tự; báo lỗi, hỗ trợ thử lại.
- Hydrate Settings trước KPI, chặn giao diện trước khi khôi phục đúng ngày.
- Ngày Asia/Ho_Chi_Minh; tự reset khi khởi động, foreground, focus, trước thao tác và nửa đêm; tải lại chấm công, giữ Settings/token.
- Chạy typecheck, lint, Jest, kiểm tra bundle/build. Không tuyên bố force-stop/reboot/thu hồi tiến trình đã đạt nếu chưa thử Android thật.
- Cập nhật README, kiến trúc, báo cáo và tiêu chí nghiệm thu; tài liệu chuẩn docs/DAILY_STORAGE.md.
- Motion dùng token tại src/motion; luôn ưu tiên Reduce Motion của OS, không ghi storage/gọi API/tính KPI theo frame. Không phát lại mốc khi hydrate hoặc chuyển tab.
- Giữ package com.mykpi.android và signing key khi build cập nhật; tăng versionCode, không yêu cầu gỡ bản cũ. Không tuyên bố FPS native khi chưa đo trên Android.
