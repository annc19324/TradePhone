# TradePhone — Nền tảng Mua bán & Thu cũ đổi mới Điện thoại

Website mua bán và thu cũ đổi mới (Trade-in) điện thoại với giao diện đơn giản, hiện đại, công nghệ, sử dụng hoàn toàn **Font Awesome** và cơ sở dữ liệu **PostgreSQL (Neon)**.

## Tính năng chính

- **Xem sản phẩm không cần tài khoản**: Khách truy cập xem kho máy, tìm kiếm, lọc theo hãng / hình thức Trade-in / trạng thái / giá và xem thư viện ảnh + thông số kỹ thuật chi tiết tự do.
- **Đăng ký & Nhắn tin trực tiếp**: Khách hàng tạo tài khoản (Họ tên, Email, Số điện thoại Việt Nam, Mật khẩu — có validate chuẩn client & server) để nhắn tin trực tiếp và gửi ảnh máy cũ cần định giá Trade-in.
- **Trang Quản trị Admin (`/admin`)**:
  - Đăng tải nhiều ảnh điện thoại (tự động tối ưu nén ảnh, lưu trực tiếp trên PostgreSQL, chọn ảnh bìa, sắp xếp thứ tự).
  - Thêm, sửa, xóa và cập nhật trạng thái nhanh (`Còn hàng`, `Đang giao dịch`, `Đã bán`).
  - Hộp thư phản hồi tin nhắn khách hàng kèm thông tin Tên / SĐT / Email và sản phẩm đang hỏi.
  - Danh sách khách hàng đã đăng ký.

## Công nghệ sử dụng

- **Next.js 15 (App Router)** + **React 19** + **TypeScript**
- **Tailwind CSS v4** + **Font Awesome 6 Free** (`@fortawesome/fontawesome-free`)
- **PostgreSQL (Neon)** với `pg` (node-postgres)
- Xác thực phiên an toàn bằng `scrypt` password hashing + cookie `httpOnly` ký HMAC-SHA256

## Cài đặt và chạy local

1. Cài đặt thư viện:
   ```bash
   npm install
   ```

2. Tạo tệp `.env` dựa trên `.env.example` và điền `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`.

3. Khởi tạo bảng PostgreSQL và tài khoản admin:
   ```bash
   npm run db:init
   ```

4. Chạy server phát triển:
   ```bash
   npm run dev
   ```
   Mở `http://localhost:3000`.

## Triển khai (Vercel)

1. Import repository GitHub vào Vercel.
2. Cấu hình biến môi trường `DATABASE_URL` và `SESSION_SECRET` (và tùy chọn `ADMIN_USERNAME`, `ADMIN_PASSWORD`).
3. Deploy — ảnh tải lên được lưu trữ bền vững trong PostgreSQL nên không cần dịch vụ lưu trữ tệp bên ngoài.
