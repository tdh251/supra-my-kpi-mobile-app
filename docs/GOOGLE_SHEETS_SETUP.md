# Kết nối Google Sheets

Chưa có phiên đăng nhập, URL triển khai hoặc token để xác minh Google Sheets thực tế. Tất cả bước chạy trên sheet thật cần tài khoản sở hữu script/sheet. Không gửi token qua chat; nhập trực tiếp vào Cài đặt ứng dụng.

## Dùng chung Web App V12.12

Mã nguồn được cung cấp cho thấy tab `Ngay_cong` có hai hàng đầu, dữ liệu từ hàng 3:

| Cột | Ý nghĩa theo mã nguồn cũ |
|---|---|
| A | ID |
| B | Ngày |
| C | Trạng thái |
| D | Check-in, dạng phần ngày |
| E | Check-out, dạng phần ngày |
| F | Giờ tăng ca, dạng phần ngày |
| G | Giờ làm sau nghỉ, dạng phần ngày |
| H | Ghi chú người dùng |
| I | Cập nhật lúc |

Đây là kết quả đọc mã nguồn, chưa phải kiểm tra sheet đang hoạt động. API yêu cầu đối chiếu tiêu đề thực tế trước khi ghi.

1. Sao lưu phiên bản Apps Script hiện hành và kiểm tra sheet đích.
2. Trong **cùng project Apps Script** của Web App, thêm các tệp từ `google-apps-script`. Tệp `Code.gs` của API phải đặt tên **MobileApi.gs** khi thêm để tránh ghi đè Code.gs cũ. API không khai báo `doGet`, giữ nguyên giao diện Web App.
3. Trong Project Settings → Script Properties đặt:

| Property | Giá trị |
|---|---|
| API_TOKEN | Chuỗi bí mật ngẫu nhiên ít nhất 32 ký tự |
| SPREADSHEET_ID | ID sheet đang dùng, tự nhập từ tài khoản của bạn |
| SHEET_NAME | Tên tab chấm công đã kiểm tra, thường là Ngay_cong theo source cũ |
| SCHEMA_MODE | legacy-v12 |
| EXPECTED_HEADERS_JSON | Mảng JSON chín tiêu đề thật của hàng 2 |

4. Chạy `inspectAttendanceSchema()` để chỉ đọc và in mảng tiêu đề. Đối chiếu A:I với bảng trên, sau đó sao chép đúng mảng vào `EXPECTED_HEADERS_JSON`. Hàm không sửa sheet, không in token. Cấu hình sai/hàng tiêu đề khác sẽ trả `SCHEMA`, không tự sửa hoặc tạo thêm sheet.
5. Cấp quyền spreadsheets khi Apps Script yêu cầu. Giữ timezone `Asia/Ho_Chi_Minh`; nếu project cũ có manifest/scopes khác, hợp nhất timezone/scopes cần thiết, không ghi đè toàn bộ manifest cũ.
6. Web App cũ tự trừ 60 phút, trong khi Android cho chỉnh thời gian nghỉ và ngày checkout. Sinh bản Code.gs tương thích riêng:

```powershell
# Giải nén zip tài liệu đến một thư mục tham chiếu rồi truyền đường dẫn Code.gs:
node scripts/prepare-webapp-compat.cjs <duong-dan-Code.gs-V12.12>
```

Bản vá ở `artifacts/webapp-compat/Code.gs`: dashboard dùng thời lượng cột G, công thức lịch sử lấy G × 24. Xem diff và dùng bản này thay Code.gs Web App khi triển khai. Không thay đổi các tệp Index.html/Ai.gs, không tự chạy getDashboard lên sheet. Script dừng nếu source khác mẫu đã phân tích. Với dữ liệu cũ, kiểm tra G có giờ đúng; nếu chưa, xác nhận/chỉnh sửa ngày đó trước. Các hàng có công thức trong ô cần ghi sẽ bị API từ chối để tránh ghi đè.

7. Deploy → Manage deployments → Edit → New version. Web App chạy bằng tài khoản sở hữu; quyền truy cập cần cho phép app Android gọi không qua trang đăng nhập. Mọi `doPost` vẫn bắt buộc token. Nếu chính sách Workspace không cho phép deployment này, cần cơ chế xác thực khác; không bỏ xác thực token để vượt chính sách.
8. Sao chép URL HTTPS `https://script.google.com/macros/s/<deployment-id>/exec`. Trong My KPI nhập URL/token, Kiểm tra kết nối, Lưu kết nối. Mở Chấm công, tải lại; thử trên ngày công được bạn cho phép, đối chiếu dữ liệu trong Sheet và Web App.

Adapter giữ A/B/C/H và toàn bộ dữ liệu khác. API không gọi hàm đồng bộ lịch sử KPI cũ. Note ô B chứa metadata có tiền tố riêng: timestamp checkout có ngày, phút nghỉ, request ID. Không xóa note này khi sửa trực tiếp Sheets. Khi cập nhật từ Web App, thời gian cập nhật thay đổi làm metadata cũ hết hiệu lực; dùng lại quy tắc 60 phút của Web App cho bản ghi đó.

Apps Script LockService chỉ phối hợp được các yêu cầu trong cùng project; vì vậy không tạo project Android riêng trỏ vào cùng sheet cũ. Không sửa ngày công bằng nhiều script khác nhau đồng thời.

## Ca qua đêm cũ thiếu ngày kết thúc

Không tự suy đoán ngày. API trả `LEGACY_OVERNIGHT`, giữ nguyên dữ liệu. Người quản trị kiểm tra ca thật và đặt Script Properties `LEGACY_FIX_DATE`, `LEGACY_FIX_CHECKOUT_DATE` (yyyy-MM-dd), `LEGACY_FIX_BREAK_MINUTES`; sau đó chạy thủ công `migrateLegacyOvernight()`. Hàm sửa đúng một ngày, yêu cầu ca hợp lệ ≤24 giờ, giữ ID/ngày/trạng thái/ghi chú và không ghi đè công thức. Xóa các property sửa ca sau khi hoàn tất. Thử tải lại ứng dụng và đối chiếu giờ công.

## Chỉ tạo sheet mới khi chưa có bảng chấm công

Đặt `SCHEMA_MODE=native-v1`, SPREADSHEET_ID và SHEET_NAME của đích mới. Chạy thủ công `initializeNewAttendanceSheet()`. Hàm từ chối nếu tab đã tồn tại; API không tự gọi hàm này. Schema dự phòng có Date, CheckIn, CheckOut, BreakMinutes, WorkingHours, CreatedAt, UpdatedAt, RequestId. Timestamp có ngày và timezone; RequestId hỗ trợ nhận diện ghi lặp.

## An toàn và lỗi mạng

Token chỉ ở Script Properties và SecureStore Android, gửi trong POST body. Đổi token trên máy chủ thì cập nhật app. Không gửi token trong URL, không ghi token vào log. Mọi API đọc/ghi đều xác thực. Timeout không đồng nghĩa chưa ghi: tải lại để xác minh. Ngày trùng trong dữ liệu hiện có được báo lỗi; hệ thống không tự gộp hoặc xóa bản ghi.
