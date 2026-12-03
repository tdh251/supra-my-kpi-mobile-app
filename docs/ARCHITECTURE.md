# Kiến trúc

## Lớp motion 1.1.0

`src/motion` tách khỏi engine và store sản lượng. Reanimated Shared Values điều khiển text native qua animatedProps, SVG strokeDashoffset, màu, opacity và transform. Counter bắt đầu từ giá trị đang hiển thị, không từ 0 khi khôi phục; defaultValue của TextInput được giữ cố định để tránh React Native đẩy số đích trước animation. Các giá trị thật được cập nhật theo luồng cũ.

MotionProvider đọc lựa chọn Settings và AccessibilityInfo; OS Reduce Motion luôn có quyền ưu tiên. Trường motion tùy chọn được chuẩn hóa về system khi đọc Settings cũ; các khóa AsyncStorage, DailyKpiData schemaVersion 1 và SecureStore giữ nguyên.

Root dùng subscription hẹp qua useShallow. Đồng hồ nằm trong LiveClock riêng nên mỗi tick không render lại cả màn Chấm công. Bảng chỉ animate ô cần thêm khi đo được ô đang trong viewport. Haptic có giới hạn tần suất và chỉ gọi theo sự kiện, không theo frame. Modal dùng đúng một lớp motion; kéo đóng chỉ nhận gesture ở handle để không tranh cuộn form.

Chi tiết và giới hạn đo đạc: MOTION_DESIGN.md.

Expo Router tổ chức ba tab. PaperProvider cung cấp Material Design 3 và theme, SafeAreaProvider bảo vệ phần nội dung sát mép màn hình. Component chung quản lý form modal có cuộn, bàn phím, snackbar và xác nhận.

`utils/kpi.ts` là engine thuần: tổng hợp từ bản ghi gốc, kiểm tra dữ liệu, tính giờ định mức, KPI, đóng góp và gợi ý. Không phụ thuộc React hoặc storage. `utils/attendance.ts` tính chênh lệch timestamp đầy đủ; múi giờ cố định UTC+07, không suy đoán ngày ca qua đêm.

Zustand có ba store riêng:

| Store | Dữ liệu | Lưu trữ |
|---|---|---|
| kpiStore | Ngày hiện tại, ba danh sách sản lượng, giờ dự tính | AsyncStorage, duy nhất một snapshot DailyKpiData |
| settingsStore | Định mức, giờ mặc định, theme, mốc, URL | AsyncStorage; token SecureStore |
| attendanceStore | Ngày hiện tại, ca đang mở, tháng và lịch sử tải | Chỉ RAM |

Hydrate Settings trước, sau đó khôi phục snapshot KPI đúng ngày trước khi mở tab. Ghi tuần tự mọi thay đổi qua một hàng đợi. Tự thay dữ liệu ngày cũ bằng ngày mới khi khởi động, foreground, focus KPI, trước thao tác và nửa đêm Việt Nam; dùng giờ mặc định từ Settings và tải lại chấm công. Xem DAILY_STORAGE.md.

Chỉ sử dụng giờ công khi ngày trùng phiên, check-in/out hợp lệ, giờ sau nghỉ >0 và dữ liệu vừa được xác minh. Khi tải lỗi, app dùng giờ dự tính và ghi rõ nguồn. Thay định mức/giờ công tính lại kết quả qua hook `useKpi`.

API dùng POST cho cả đọc và ghi, token trong JSON body qua HTTPS; không dùng query token. AbortController giới hạn chờ 20 giây. Store khóa thao tác và giữ request ID của yêu cầu chưa xác nhận để thử lại có nhận diện. Generation counter loại phản hồi cũ sau khi đổi/ngắt kết nối.

Apps Script xác thực SHA-256 so sánh toàn bộ byte, khóa ScriptLock cho đọc/ghi cùng project Web App cũ, kiểm tra schema trước truy cập, chống ngày trùng và optimistic concurrency khi sửa. Request ID cuối cùng lưu cùng bản ghi hoặc metadata note. Ca đã check-in/out bị chặn khi gửi thao tác mới trùng. Không có hàng đợi offline hoặc retry ghi nền.

Adapter legacy chỉ ghi cột chấm công cần thiết, giữ ID/ngày/trạng thái/ghi chú. Ngày check-out và thời gian nghỉ nằm trong note của ô ngày, không tạo sheet chấm công phụ. Cột G chứa thời lượng dùng chung. Bản vá Web App được sinh ra riêng để review, không chỉnh sửa zip gốc. Google Sheets không phải cơ sở dữ liệu có transaction nhiều ô: sau lỗi giữa chừng phải tải lại kiểm tra; không tự báo thành công hoặc thử ghi mù quáng.

Không triển khai backend riêng, Firebase, SQLite, đồng bộ sản lượng hoặc lưu lịch sử KPI. Web chỉ là mục tiêu kiểm thử UI; token ở RAM trên web và không cam kết CORS của Apps Script cho website công khai. Android là nền tảng phát hành.
