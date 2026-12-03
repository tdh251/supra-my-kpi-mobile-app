# Lưu sản lượng theo ngày

Yêu cầu này ưu tiên hơn cơ chế RAM cũ. Zustand quản lý giao diện; AsyncStorage giữ duy nhất khóa my-kpi-daily-v1 với DailyKpiData: date (YYYY-MM-DD, Asia/Ho_Chi_Minh), plannedWorkingHours, evenEntries, mixOddEntries, mixEvenEntries, updatedAt, schemaVersion=1.

Khởi động tải Settings trước, khóa giao diện, đọc và kiểm tra snapshot. Cùng ngày khôi phục đầy đủ bản ghi/giờ; khác ngày khởi tạo rỗng theo giờ mặc định Settings. KPI và gợi ý luôn tính lại từ nguồn.

Thêm/sửa/xóa/đổi giờ/reset đều tự lưu qua hàng đợi Promise tuần tự. Lỗi ghi giữ RAM và hiển thị cảnh báo cùng nút thử lưu; lỗi đọc chặn giao diện và cho thử tải lại, không ghi đè dữ liệu chưa đọc. JSON/schema hỏng được báo rõ và khởi tạo lại ngày hiện tại.

Kiểm tra ngày khi khởi động, foreground, focus KPI, trước thao tác, tại nửa đêm UTC+07 và mỗi giây dự phòng. Tự xóa các mảng ngày cũ, lấy giờ mặc định Settings, lưu ngày mới, tải lại chấm công; remount giao diện để đóng form cũ. Không xóa Settings/token/Sheets. Không lưu danh sách lịch sử ngày, không gửi sản lượng lên máy chủ.

## Tiêu chí nghiệm thu

- Mở lại cùng ngày khôi phục đủ ba loại, từng lần nhập và giờ dự tính.
- Ghi liên tiếp giữ bản mới nhất; reset thủ công được lưu.
- Ngày mới khi đang mở/đã đóng và thao tác sau 00:00 không gộp ngày.
- Không hiện KPI trước hydration; lỗi đọc/ghi/schema được thông báo.
- Settings AsyncStorage, xác thực SecureStore, chấm công Sheets giữ nguyên.
- Force-stop, reboot và Android thu hồi tiến trình cần thử trên thiết bị thật. Test tái tạo state/đọc storage chỉ là mô phỏng.

AsyncStorage chưa xác nhận ghi thì việc tiến trình bị chấm dứt ngay có thể mất thao tác đang ghi; không cam kết giao dịch đã bền vững trước khi ghi hoàn tất.
