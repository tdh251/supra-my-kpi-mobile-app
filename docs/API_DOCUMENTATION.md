# API 1.0

Tất cả endpoint là POST vào Apps Script `/exec`, Content-Type `text/plain;charset=utf-8` với JSON body. Dùng HTTPS. Token bắt buộc cho mọi action; tối thiểu 32 ký tự ở máy chủ. Không truyền token bằng query string.

```json
{"action":"getAttendanceByMonth","token":"<nhap-ngoai-ma-nguon>","payload":{"month":"2026-12"}}
```

| Action | Payload | data |
|---|---|---|
| ping | {} | {version: "1.0", schema, serverTime} |
| getTodayAttendance | {} | {today: Attendance hoặc null, active: ca chưa kết thúc trong 24h hoặc null} |
| getAttendanceByMonth | {month: yyyy-MM} | Attendance[], giảm dần theo ngày |
| checkIn | {date: yyyy-MM-dd, breakMinutes} | Attendance, giờ máy chủ làm tròn |
| checkOut | {date: ngày bắt đầu ca, breakMinutes} | Attendance, ngày/giờ máy chủ đầy đủ |
| updateAttendance | {date, checkIn, checkOut hoặc null, breakMinutes, expectedUpdatedAt} | Attendance |

Thao tác ghi cần `requestId` UUID ở cấp ngoài payload. Khi phản hồi bị mất, giữ nguyên request ID cho cùng thao tác và dữ liệu. Khi sửa, `expectedUpdatedAt` phải bằng giá trị vừa đọc (chuỗi rỗng chỉ khi chưa có bản ghi). Xung đột trả CONFLICT và yêu cầu tải lại. Không thay token, action hoặc payload trong quá trình retry.

```typescript
interface Attendance {
  date: string; // yyyy-MM-dd, ngày bắt đầu ca
  checkIn: string | null; // ISO timestamp có timezone
  checkOut: string | null;
  breakMinutes: number;
  workingHours: number | null; // null khi chưa đủ ca
  status: string;
  updatedAt: string;
}
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}
```

Giờ thủ công được làm tròn ở máy chủ. Check-in phải thuộc ngày công. Không cho giờ tương lai, ca >24h, check-out trước check-in hoặc thời gian nghỉ làm giờ ròng ≤0. Ngày nghỉ có sẵn phải sửa trạng thái trên Web App trước.

Mã lỗi chính: UNAUTHORIZED, CONFIG, SCHEMA, VALIDATION, CONFLICT, DUPLICATE_DATE, REST_DAY, ALREADY_CHECKED_IN, INVALID_STATE, OPEN_SHIFT, DATE_CHANGED, LEGACY_OVERNIGHT, FORMULA, BUSY, SERVER. Apps Script ContentService thường trả HTTP 200 kể cả lỗi nghiệp vụ; client phải kiểm tra `success`.

Client phân biệt NOT_CONNECTED, NETWORK, TIMEOUT, HTTP và INVALID_RESPONSE. Timeout 20 giây; không retry ghi tự động. `null` ngày công hoặc mảng rỗng tháng là dữ liệu hợp lệ, khác lỗi kết nối. Đọc lại từ máy chủ mới sử dụng dữ liệu để cập nhật UI và giờ tính KPI.
