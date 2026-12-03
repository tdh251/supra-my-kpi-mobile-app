# My KPI · Android 1.1.0

Ứng dụng tiếng Việt tính KPI cá nhân và chấm công Google Sheets. Ba tab KPI, Chấm công, Cài đặt. Giao diện Material Design 3 dựa trên ảnh trong `tai-lieu`, hỗ trợ sáng/tối/hệ thống, màn hình nhỏ, bàn phím và Safe Area.

Bản 1.1.0 bổ sung counter, vòng KPI, phản hồi nhấn, chuyển tab, danh sách, sheet/dialog và trạng thái thành công. Tùy chọn **Hiệu ứng chuyển động** có Hệ thống / Đầy đủ / Giảm; luôn tôn trọng Reduce Motion của thiết bị. Dữ liệu, công thức, khóa lưu trữ và API chấm công giữ nguyên. Xem [MOTION_DESIGN](docs/MOTION_DESIGN.md).

## Chức năng

- Thêm, sửa, xóa Chẵn, Mix Lẻ, Mix Chẵn; cập nhật KPI và đóng góp từng loại ngay khi thay đổi.
- Mix Lẻ thực tế = tổng Units nhập − tổng PCB × số thùng Mix Chẵn. Hiển thị cảnh báo và ẩn KPI/gợi ý khi khấu trừ vượt tổng.
- Định mức mặc định 99 thùng/giờ, 240 Units/giờ, 56,3 thùng/giờ. KPI không giới hạn 100%. Gợi ý theo từng mốc độc lập, có xử lý sai số floating point.
- Mốc KPI mặc định: 80%, 100%, 110%, 130%, 150%, 180%, 210%. Bộ mặc định cũ được cập nhật khi mở lại; bộ mốc tự chỉnh được giữ nguyên.
- Chấm công dùng thời gian máy chủ, làm tròn xuống 30 phút, trừ nghỉ, xác định rõ ngày ra ca qua đêm. Sửa có xác nhận, kiểm tra xung đột, tải lịch sử theo tháng và kéo để làm mới.
- Tự lưu sản lượng, lịch sử nhập và giờ dự tính của **ngày hiện tại** bằng Zustand + AsyncStorage. Khôi phục khi mở lại cùng ngày; tự đặt lại khi sang ngày mới. Xem [cơ chế lưu theo ngày](docs/DAILY_STORAGE.md).
- Lưu **cài đặt bằng AsyncStorage**, token Android bằng **SecureStore/Keystore**. Chấm công nằm trên Sheets; điện thoại chỉ giữ lịch sử trong RAM.
- KPI hoạt động offline. Không có dữ liệu mẫu trong ứng dụng, AI, OCR, SKU hoặc lịch sử KPI lưu lâu dài.

## Công nghệ và cấu trúc

Expo SDK 58, React Native 0.88.1, React 19.3, TypeScript strict, Expo Router, React Native Paper, Lucide, Zustand, SVG, Jest và React Native Testing Library. Phiên bản khóa trong `package-lock.json`; dùng `npx expo install` cho module native.

```text
app/(tabs)/             Ba màn hình và bottom navigation
src/components/         Thành phần chung, form sản lượng và chấm công
src/utils/              Hàm thuần tính KPI, ngày giờ, validation
src/stores/             Sản lượng tự lưu theo ngày, cấu hình, trạng thái API
src/services/           API, AsyncStorage, SecureStore
google-apps-script/     API có xác thực, adapter Web App V12.12 / schema mới
tests/                  Unit, component, tích hợp và mô phỏng Apps Script
scripts/                Sinh icon, kiểm thử UI, chuẩn bị bản vá Web App, build
docs/                   Kiến trúc, công thức, API, thiết lập và báo cáo
tai-lieu/               Tài liệu gốc của người dùng, giữ nguyên
```

## Cài đặt và chạy

Yêu cầu Node 24 LTS và npm; Android SDK/JDK khi build native.

```powershell
npm ci
npm start
# Quét bằng Expo Go tương thích SDK 58 hoặc dùng development build.
npm run android
# Xem giao diện trên trình duyệt:
npm run web
```

`npm run android` khởi động Expo và mở Android đã kết nối. Build APK độc lập dùng lệnh riêng bên dưới.

```powershell
npm run typecheck
npm run lint
npm test -- --coverage
npx expo-doctor
npm run export:android
```

Kiểm thử UI trình duyệt dùng Chrome đã cài, không dùng dữ liệu Sheets thực:

```powershell
npx expo export --platform web
# Terminal thứ nhất:
python -m http.server 8087 --directory dist --bind 127.0.0.1
# Terminal thứ hai:
node scripts/ui-smoke.cjs
```

## Kết nối Google Sheets

Xem [hướng dẫn thiết lập](docs/GOOGLE_SHEETS_SETUP.md). Dự án đã phân tích mã nguồn `KPI_WebApp_V12_12.zip`: dùng tab `Ngay_cong`, hàng dữ liệu bắt đầu từ 3, chín cột A:I. Chưa truy cập spreadsheet thật hay triển khai endpoint thay người dùng.

Thêm API vào cùng Apps Script hiện tại, khai báo Script Properties, kiểm tra tiêu đề thực tế rồi triển khai phiên bản mới. Trong app, nhập URL HTTPS `/exec` và token tại Cài đặt, bấm Kiểm tra kết nối rồi Lưu kết nối. Không đưa token vào mã nguồn, `.env` hoặc cuộc trò chuyện. Không có chức năng đọc/ghi nào bỏ qua xác thực.

## Build và cập nhật

```powershell
npm run build:apk
# Build đám mây khi đã có tài khoản Expo:
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform android --profile production
```

Xem [BUILD_GUIDE](docs/BUILD_GUIDE.md) để thiết lập SDK, JDK và chữ ký. Profile preview tạo APK; production tạo AAB. Không tự phát hành Google Play, tạo tài khoản hay dùng dịch vụ trả phí.

Bản APK 1.1.0 đã build và xác minh tại `artifacts/My-KPI-1.1.0.apk` trên máy triển khai (~100 MB, Android 7 trở lên, bốn ABI). Chứng chỉ ký trùng bản 1.0.0 trước nâng cấp. Tệp build được gitignore; repo chứa mã nguồn và hướng dẫn tái tạo. Xem [báo cáo kiểm thử](docs/TEST_REPORT.md) để đối chiếu SHA256 và các giới hạn chưa kiểm tra trên thiết bị/Sheets thật.

Khi cập nhật: giữ package `com.mykpi.android`, tăng version/versionCode, dùng đúng khóa ký của bản trước. Chạy lại typecheck/lint/test/doctor và build. Cài bản cập nhật bằng `adb install -r <APK>` nếu chữ ký khớp; cài đặt và sản lượng cùng ngày được giữ trong AsyncStorage.

## Xử lý lỗi thường gặp

- **KPI hiện “—”**: kiểm tra số giờ, định mức, Units khấu trừ và thông báo lỗi; không tự ép Units âm về 0.
- **API trả HTML**: URL cần `/exec`, triển khai Web App đúng quyền và phiên bản có `doPost`. `/dev` không dùng cho app.
- **UNAUTHORIZED**: token phải khớp Script Properties; token máy chủ ít nhất 32 ký tự.
- **SCHEMA**: kiểm tra tiêu đề thật với `inspectAttendanceSchema`; không đổi tiêu đề để ép API hoạt động.
- **TIMEOUT**: yêu cầu có thể đã lưu; tải lại để xác minh trước khi thao tác tiếp. App không retry ghi tự động.
- **LEGACY_OVERNIGHT**: dữ liệu cũ thiếu ngày ra ca; xem hướng dẫn sửa có ngày rõ ràng trong tài liệu Sheets.
- **Cấu hình hỏng**: thông báo lỗi, dùng mặc định tạm thời và giữ nguyên bản lưu cũ cho đến khi người dùng chủ động lưu.
- **Expo Go sai SDK**: dùng phiên bản Expo Go tương thích hoặc tạo development build. Không ép phiên bản React Native khác bộ SDK.

Kết quả chạy thực tế và các giới hạn còn lại nằm trong [TEST_REPORT](docs/TEST_REPORT.md).
