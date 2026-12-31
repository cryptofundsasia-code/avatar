# SPLAT MODEL · Phòng trưng bày thời trang 3D

Chạy tại thư mục gốc bằng `python -m http.server 8000` rồi mở [trang cục bộ](http://localhost:8000/). Trên Windows có thể thay python bằng py. Dùng trình duyệt hỗ trợ WebGL 2 và bật tăng tốc đồ họa. GitHub Pages có thể phục vụ trực tiếp nhánh main, thư mục gốc.

- Chọn ảnh nhỏ, dùng phím mũi tên hoặc mở **Bộ sưu tập** để lọc 8 mẫu toàn góc và 3 mẫu xoay ngang.
- Kéo để xoay, cuộn hoặc chụm hai ngón để thu phóng. Nháy đúp để về góc ban đầu.
- Chọn **Tải ảnh** hoặc kéo một ảnh vào trang. Ảnh mới thay ảnh cá nhân trước đó. Khi tải lại trang, ảnh cá nhân biến mất.
- Ảnh được giải mã trên thiết bị, giữ tỉ lệ và đưa cạnh dài về 620 điểm. Màu, độ trong suốt, độ sáng làm mờ và khoảng cách tới tâm tạo bề mặt Gaussian dạng phù điêu SPZ v3. Góc ngang giới hạn ±38°. Không suy ra mặt khuất hay kích thước thật. Hãy dùng PNG nền trong suốt để tách chủ thể.
- Tệp photo.js xử lý ảnh. catalog.json chứa thông tin và góc máy. viewer.js là bản đóng gói từ nguồn SPLAT MODEL được cung cấp, có sửa đường dẫn, giao diện và tích hợp ảnh. Mẫu 02 được ghép từ velvet.part00 đến velvet.part02 theo đúng thứ tự trong bộ nhớ. Các ảnh xem trước 09–11 được dựng từ mô hình tương ứng.

Giữ thông tin tác giả gốc @aipixz. Quyền đối với ảnh, mô hình và thư viện thuộc các chủ sở hữu tương ứng.
