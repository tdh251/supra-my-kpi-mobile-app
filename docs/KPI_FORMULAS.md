# Công thức KPI

Mốc mặc định: **80%, 100%, 110%, 130%, 150%, 180%, 210%**. Khi nâng cấp, chỉ thay bộ mốc trùng hoàn toàn bộ mặc định cũ; giữ nguyên bộ mốc tự chỉnh.

Định mức mặc định Chẵn = 99 thùng/giờ; Mix Lẻ = 240 Units/giờ; Mix Chẵn = 56,3 thùng/giờ. Định mức sử dụng thực tế lấy từ Cài đặt.

```text
Chẵn = Σ boxes của Chẵn
Mix Lẻ gốc = Σ units
Mix Chẵn = Σ boxes của Mix Chẵn
Khấu trừ = Σ (pcb × boxes) của Mix Chẵn
Mix Lẻ ròng = Mix Lẻ gốc − Khấu trừ
Giờ định mức = Chẵn/rate.even + Mix Lẻ ròng/rate.mixOdd + Mix Chẵn/rate.mixEven
KPI = Giờ định mức / Giờ làm việc × 100
```

Giờ làm việc mặc định 8; có thể nhập trực tiếp hoặc tăng/giảm 0,5. Khi tùy chọn tự dùng giờ công bật, check-in/out đầy đủ, ngày khớp và đã xác minh máy chủ thì dùng `(out − in)/3600000 − breakMinutes/60`.

Không làm tròn trung gian. Chỉ hiển thị KPI hai chữ số thập phân, dùng vi-VN. KPI có thể vượt 100%; hình vòng tròn giới hạn 100%.

Ví dụ bắt buộc: 2.000 Units gốc, các bản ghi Mix Chẵn `(PCB12,10)`, `(PCB24,5)`, `(PCB6,10)` cho 25 thùng, khấu trừ 300 Units và Mix Lẻ ròng 1.700 Units. Sửa/xóa bản ghi chỉ đổi nguồn; tổng khấu trừ luôn tính lại, không sửa Units gốc.

Gợi ý mốc T:

```text
Giờ còn = max(0, T/100 × Giờ làm việc − Giờ định mức)
Chẵn cần = ceil(Giờ còn × rate.even)
Mix Lẻ cần = ceil(Giờ còn × rate.mixOdd)
Mix Chẵn cần = ceil(Giờ còn × rate.mixEven)
```

Ba cột là ba phương án độc lập. Mix Chẵn mới yêu cầu cộng Units gốc tương ứng vào Mix Lẻ trước khi khấu trừ. Đổi phân loại Units cũ sang Mix Chẵn có mức thay đổi KPI khác.

Dung sai tương đối theo Number.EPSILON xử lý chênh lệch rất nhỏ tại mốc đã đạt; ceil dùng dung sai có giới hạn để không làm thiếu nhiều đơn vị khi giá trị lớn. Số nguyên đầu vào và tổng phải nằm trong giới hạn safe integer. NaN, Infinity, số âm, số lẻ cho sản lượng, định mức/giờ bằng 0 bị chặn. Mix Lẻ ròng âm vẫn hiển thị số âm và cảnh báo, ẩn KPI/gợi ý.

Giờ chấm công làm tròn xuống 30 phút ở Asia/Ho_Chi_Minh. Ví dụ 07:24 → 07:00, 16:48 → 16:30; trừ 60 phút còn 8,5 giờ. Ca phải >0, tối đa 24 giờ và sau nghỉ vẫn >0. Check-out nhỏ hơn check-in cùng ngày bị từ chối; ca qua đêm cần timestamp ngày kế tiếp.
