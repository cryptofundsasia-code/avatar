# SPLAT MODEL · Phòng trưng bày thời trang 3D

Chạy tại thư mục gốc bằng `python -m http.server 8000` rồi mở [trang cục bộ](http://localhost:8000/). Trên Windows có thể thay python bằng py. Dùng trình duyệt hỗ trợ WebGL 2 và bật tăng tốc đồ họa. GitHub Pages có thể phục vụ trực tiếp nhánh main, thư mục gốc.

- Chọn ảnh nhỏ, dùng phím mũi tên hoặc mở **Bộ sưu tập** để lọc 8 mẫu toàn góc và 3 mẫu xoay ngang.
- Kéo để xoay, cuộn hoặc chụm hai ngón để thu phóng. Nháy đúp để về góc ban đầu.
- Chọn **Tải ảnh** hoặc kéo một ảnh vào trang. Ảnh mới thay ảnh cá nhân trước đó. Khi tải lại trang, ảnh cá nhân biến mất.
- Ảnh được giải mã trên thiết bị, giữ tỉ lệ và đưa cạnh dài về 480 điểm. Trình xem tạo mô hình Gaussian SPZ v3 hai mặt, ước lượng độ dày theo khoảng cách đến đường viền. Kéo ngang để xoay đủ 360° hoặc chọn **Mặc định**, **Cận cảnh**, **Nghiêng**, **Mặt sau**.
- Với một ảnh, mặt sau lấy màu làm mờ từ mặt trước. Chọn **Thêm ảnh mặt sau** để ghép ảnh thật vào bề mặt phía sau. Dùng hai ảnh cùng tư thế, cùng khung hình, ưu tiên PNG nền trong suốt. Nền đơn sắc được tách tự động và có thể làm mất chi tiết gần màu nền. Hình khối là mô phỏng, không đo được kích thước hoặc khôi phục chính xác phần bị che.
- Google Fonts gồm Be Vietnam Pro và Playfair Display được lưu cục bộ trong thư mục fonts cùng giấy phép tương ứng.
- Tệp photo.js xử lý ảnh. catalog.json chứa thông tin và góc máy. viewer.js là bản đóng gói từ nguồn SPLAT MODEL được cung cấp, có sửa đường dẫn, giao diện và tích hợp ảnh. Mẫu 02 được ghép từ velvet.part00 đến velvet.part02 theo đúng thứ tự trong bộ nhớ. Các ảnh xem trước 09–11 được dựng từ mô hình tương ứng.

Giữ thông tin tác giả gốc @aipixz. Quyền đối với ảnh, mô hình và thư viện thuộc các chủ sở hữu tương ứng.
