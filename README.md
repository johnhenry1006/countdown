# CountDown
Frontend tĩnh HTML/CSS/JavaScript, không cần npm hay backend. Mở `index.html` trực tiếp hoặc chạy `python3 -m http.server 8000` từ thư mục gốc và truy cập http://localhost:8000.

## Cấu trúc mã nguồn

- `index.html` là trang chính. `effects-preview.html` là trang thử dùng chung hiệu ứng.
- `src/js/app.js` kết nối điều hướng, xem giờ, bấm giờ, đếm ngược sự kiện, chuông báo và cài đặt. Mỗi chức năng có tệp riêng trong `src/js/`.
- `src/js/celebration/` tách cửa sổ chúc mừng, hoạt ảnh trên canvas và nhạc nền.
- `src/css/site.css` nạp các nhóm CSS theo thứ tự. CSS của màn chúc mừng và trang thử nằm riêng trong `src/css/`.
- `assets/` chứa favicon và ảnh hiệu ứng. `og-image.jpg` vẫn ở thư mục gốc để giữ nguyên URL chia sẻ.
- `tests/` chứa kiểm thử Chrome cho các luồng chính và bố cục desktop/mobile.

## Public
Triển khai `index.html`, `effects-preview.html`, `og-image.jpg`, `src/` và `assets/` lên hosting tĩnh, giữ nguyên cấu trúc thư mục. Không cần lệnh build. Múi giờ đồng hồ mặc định Việt Nam, sự kiện sử dụng múi giờ thiết bị. Đồng hồ và timer dựa trên thời gian thiết bị, không đồng bộ máy chủ. Sự kiện đã đặt không được lưu khi tải lại. Không có thông báo nền.

### Màn chúc mừng

Trong tab **Đếm ngược**, mở **Thiết lập sự kiện**, chọn dịp và ngày giờ rồi bấm **Áp dụng**. Form tự thu gọn khi áp dụng thành công. **Xem thử hiệu ứng** dùng nội dung đang điền mà không thay đổi bộ đếm đã áp dụng. Với ngày kỷ niệm, **Tên hiển thị** là tùy chọn và chỉ được lấy từ ô này. Hẹn giờ thông thường và dịp **Sự kiện khác** vẫn dùng chuông báo.

Trong tab **Cài đặt → Hiệu ứng chúc mừng**, nút **Âm thanh** bật hoặc tắt âm thanh chúc mừng. Website lưu lựa chọn trên trình duyệt. Màn Năm mới và Sinh nhật dùng Web Audio, theo cài đặt âm thanh chung và âm lượng của website. Trình duyệt có thể yêu cầu tương tác trước khi phát. Pháo hoa Năm mới tự chạy, còn chế độ giảm chuyển động giữ lại lời chúc nhưng bỏ hoạt ảnh. Bản thử `effects-preview.html` dùng cùng mã và ảnh với trang chính.

Kiểm tra luồng tích hợp với Node.js 22+ và Chrome bằng `node tests/celebration-smoke.mjs`. Nếu Chrome có tên hoặc đường dẫn khác, đặt `CHROME_BIN`. Để kiểm tra qua HTTP, đặt `COUNTDOWN_BASE_URL` thành địa chỉ máy chủ tĩnh, có dấu `/` ở cuối.

### Ảnh xem trước khi chia sẻ

Triển khai `og-image.jpg` cùng thư mục với `index.html`. Nếu đổi tên miền, cập nhật `og:url` và `og:image` trong `index.html` bằng URL HTTPS công khai tương ứng của trang và ảnh.

### Hình nền

Vào **Cài đặt → Hình nền** để chọn ảnh JPG, PNG hoặc WebP cho toàn bộ website. Điều chỉnh **Độ tối** để dễ đọc đồng hồ hoặc bấm **Khôi phục mặc định** để xóa ảnh đã chọn. Ảnh và độ tối chỉ lưu trên trình duyệt hiện tại, không tải lên máy chủ. Các màn chúc mừng vẫn dùng nền riêng.

## V2 — Adaptive Responsive
- Trang tự mở rộng theo nội dung, không khóa scroll. Màn hình đủ cao hiển thị trọn trang; màn hình thấp có scroll dọc.
- Button 34–40px theo chiều cao viewport; thiết bị cảm ứng tối thiểu 40px.
- Kiểm tra Chromium bằng HTML nhúng CSS/JS: 1920×1080, 1366×768, 1024×600, 390×844, 320×568 trên 4 trang, gồm chế độ đếm ngược trong trang đếm giờ. Không tràn ngang; hai kích thước desktop lớn không cuộn dọc. Bấm giờ: bắt đầu, tạm dừng, đặt lại đã kiểm tra.
- Môi trường kiểm thử chặn URL file://, nên chưa xác minh tải tài nguyên qua hosting thực tế. Chưa public website.

## V3 — Âm thanh hết giờ
Chuông tổng hợp Web Audio phát một lần khi đếm ngược hoặc sự kiện đã áp dụng kết thúc. Bật/tắt và nghe thử trên hai trang. Cần tương tác với trang để trình duyệt cho phép âm thanh; tab bị treo, thiết bị ngủ hoặc chế độ im lặng có thể ngăn chuông. Không cần tải MP3.

## V4 – Chuông lớn hơn
Chuông triangle 880/1320 Hz, 12 nhịp khoảng 5 giây; âm lượng mặc định 85%, chỉnh 0–100% đồng bộ hai trang. Tắt âm thanh hoặc đặt lại bộ đếm sẽ dừng chuông. Âm lượng thực phụ thuộc thiết bị.

## V5 — Chuông 10 giây
24 nhịp luân phiên trong 10 giây, âm lượng mặc định 100%, điều chỉnh 0–100%. Tắt âm thanh hoặc đặt lại để dừng sớm. Nghe thử cũng kéo dài 10 giây.

## V6 – Clock depth
Thêm bóng nhiều lớp cho panel, ô số và chữ số ở cả bốn trang; giảm glow trên mobile. Không thay đổi kích thước, HTML hoặc JavaScript V5.

## V7
Tăng bóng nổi và ánh sáng đỏ cho đồng hồ; thêm phiên bản URL CSS để hạn chế cache cũ.


## V8
- Tách bộ chọn múi giờ lên phía trên cụm đồng hồ ở trang Xem giờ.
- Giữ ngày tháng ở bên dưới để bố cục thoáng và cân đối hơn.
- Cập nhật query string CSS sang `style.css?v=8` để giảm lỗi cache.

## V9
- Tab Cài đặt riêng cho múi giờ, âm thanh, âm lượng, nghe thử và dừng chuông. Tùy chọn lưu trên trình duyệt bằng localStorage.
- Các trang đồng hồ không còn bộ điều khiển cài đặt.

## V10
- Ba nút âm thanh cùng hàng; âm lượng nằm trên hàng riêng. JavaScript giữ nguyên.


## V11
- Bỏ hai CTA trong hero trang chủ; giữ nguyên điều hướng và các chức năng khác.

## V12
- Chuyển form sự kiện ra ngoài, ngay trên khung đồng hồ. Giữ nguyên logic.


## V13
- Tách tab chế độ Bấm giờ / Đếm ngược ra ngoài khung đồng hồ.
- Tách cụm nút Đặt lại / Bắt đầu / Tạm dừng ra dưới khung đồng hồ.
- Giữ ô nhập thời lượng, số đồng hồ và trạng thái ở trong khung chính.
- Cập nhật tham số CSS sang `style.css?v=13` để hạn chế cache.

## V14
- Căn nội dung từ trên xuống ở cả năm tab, giảm khoảng trống dưới header. Footer vẫn ở cuối khi nội dung ngắn; cuộn tự nhiên khi cần.
