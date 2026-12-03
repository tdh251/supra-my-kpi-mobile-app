# Motion Design — My KPI 1.1.0

Giữ nguyên layout, màu nhận diện, công thức, định mức, tích hợp Sheets, dữ liệu theo ngày và toàn bộ storage keys. Package `com.mykpi.android`, versionCode 2. Không thay signing configuration hoặc tạo keystore mới.

## Tokens và thành phần

| Thành phần | Chuyển động |
|---|---|
| Instant / Fast / Normal / Slow | 80 / 140 / 220 / 320ms |
| Counter / Progress / Stagger token | 450 / 500 / 35ms |
| AnimatedNumber | Native TextInput không chỉnh sửa; tabular numbers, vi-VN; thay animation từ giá trị đang hiển thị |
| AnimatedProgressRing | animatedProps cho SVG, hình ảnh clamp 100%, số KPI không clamp; đổi màu nhẹ khi đạt 100% |
| AnimatedPressable / MotionButton / MotionIconButton | Scale 0,97 khi nhấn; spring về 1 khi thả/hủy; không trì hoãn onPress |
| AnimatedListItem | Fade/translateY 10dp cho bản ghi mới, FadeOut khi xóa, LinearTransition cho bố cục; ID ổn định |
| AnimatedSuccessCheck | Fade/scale nhỏ khi vừa đạt; không phát lại lúc mount/khôi phục/đổi nguồn giờ |
| Tab icon / label | Crossfade icon và indicator, màu label interpolate; chuyển màn fade 200ms, không unmount vì animation |
| Sheet / Confirm | Modal animationType none; spring cho sheet, fade backdrop, dialog fade/scale; giữ presence khi đóng |
| DataChange | Fade nhẹ dữ liệu chấm công khi revision thực đổi; giữ bản đọc cũ trong lúc refresh theo luồng hiện có |

Easing chính Ease Out Cubic; spring damping 25, stiffness 300, mass 0,8, overshootClamping. Sheet kéo xuống chỉ trên handle bằng PanResponder; cập nhật shared value từ gesture JS, hồi vị/đóng qua Reanimated. Nội dung cuộn và bàn phím vẫn dùng ScrollView + KeyboardAvoidingView cũ. Không tuyên bố gesture xử lý hoàn toàn trên UI thread.

## Reduce Motion và dữ liệu

Settings có `motion`: system (mặc định), full, reduced. Thuộc tính cũ thiếu motion được đọc thành system, không reset các trường khác. Khi OS bật Reduce Motion, full không được ép hoạt ảnh mạnh. Counter hiện trực tiếp, press không scale, sheet không slide, tab không fade, Paper giảm animation scale. Chuyển lựa chọn khi đang đóng form vẫn hoàn tất đóng, tránh form ẩn bị kẹt.

Không ghi AsyncStorage, gọi API hoặc chạy công thức KPI mỗi animation frame. Counter và vòng chỉ phục vụ hiển thị; thêm/sửa/xóa, tính KPI và hàng đợi lưu chạy ngay như trước. Đóng modal giữ phần hiển thị thêm một khoảng ngắn để fade kết thúc; dữ liệu đã được cập nhật trước đó.

Không có confetti, animation nền vô hạn hoặc rung theo từng chữ số. Haptic xác nhận thêm/sửa/xóa, mốc vừa đạt và check-in/out đã xác nhận; hạn chế tần suất để không rung liên tục. Không phát success trước khi API write và tải lại được xác nhận theo luồng API cũ. Không sửa endpoint Apps Script.

## Hiệu năng và kiểm chứng

- Đồng hồ chỉ render LiveClock mỗi giây; root chọn riêng ready/date/storageError thay vì toàn bộ sản lượng.
- Shared Values + animatedProps/styles, không setState theo frame; hủy animation khi đổi đích hoặc unmount.
- Ô mục tiêu đo viewport khi giá trị đổi; ô ngoài viewport cập nhật trực tiếp. Không animate lại toàn bộ bảng.
- Giữ ScrollView hiện có, stable keys theo ID; không thay danh sách bằng thư viện bottom sheet/virtualization mới gây thay đổi kiến trúc.
- Bài kiểm tra trình duyệt lấy mẫu các giá trị trung gian thực; đây là kiểm tra chức năng motion, không phải benchmark FPS Android.
- Unit test dùng resolver/mock chính thức Reanimated/Worklets, không đại diện hiệu năng native.
- Chưa có Android device/emulator kết nối để đo FPS, dropped frames, bàn phím native, haptic hay thử cài đè. Không tuyên bố đạt 60/90/120 FPS. Mục tiêu 60 FPS cần nghiệm thu trên Android cấu hình phổ thông bằng bản release.

## Build cập nhật

Reanimated 4.7.1 và Worklets 0.13.0 được khai báo trực tiếp bằng expo install cho SDK 58, thay các bản transitive trước đó. React/React Native/Expo, Paper, SVG và Gesture Handler không nâng cấp. Không thêm bottom-sheet package. Script build lấy phiên bản app.json để đặt tên APK, ví dụ `artifacts/My-KPI-1.1.0.apk`.

So sánh chứng chỉ APK mới với bản 1.0.0 trước khi bàn giao; cài cập nhật bằng `adb install -r` khi chữ ký khớp, không gỡ ứng dụng. Báo cáo build/chữ ký/SHA256 và phạm vi kiểm thử nằm trong TEST_REPORT.md.

Tài liệu đối chiếu: [Expo Reanimated SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/reanimated/), [Reanimated accessibility](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/), [Jest testing](https://docs.swmansion.com/react-native-reanimated/docs/guides/testing/).
