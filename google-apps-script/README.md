# API chấm công My KPI

Đọc [GOOGLE_SHEETS_SETUP](../docs/GOOGLE_SHEETS_SETUP.md) trước khi triển khai. Dùng chung Apps Script/sheet hiện có nếu có Web App V12.12; không tự tạo sheet khác. Khi thêm vào project cũ, đặt tệp API Code.gs thành **MobileApi.gs** để giữ Code.gs Web App.

Các tệp còn lại có thể thêm với tên riêng hiện tại. Giữ `doGet` cũ, chỉ có một `doPost`. Script Properties chứa token, spreadsheet ID, tên sheet, chế độ schema và tiêu đề mong đợi. Mọi thao tác đọc/ghi đều cần xác thực. Không có credential thực trong bộ mã này.

Schema fallback native-v1 chỉ tạo bằng hàm thủ công `initializeNewAttendanceSheet`, từ chối tab đã tồn tại. Adapter legacy-v12 giữ chín cột nguồn và ghi metadata note của ô ngày. Không xóa, gộp hoặc ghi đè công thức. Code hỗ trợ cả check-in/out máy chủ, chỉnh sửa có optimistic concurrency và request ID chống lặp.

API được kiểm thử bằng mô phỏng Apps Script trong Jest, chưa được coi là tích hợp Google Sheets thực tế cho đến khi thử với deployment và dữ liệu thật được cho phép.
