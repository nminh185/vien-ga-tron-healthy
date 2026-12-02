# Viên Gà Tròn Healthy — Full-Stack Storefront & Admin

Trang bán hàng trực tuyến và hệ thống quản trị đơn hàng cho **Viên Gà Tròn Healthy** (TP.HCM).

## Tính năng chính
- **Storefront (`/`)**: 5 vị ức gà viên, 7 vị ức gà nấu chậm Sous-vide (150 g/túi), Combo meal prep, bộ lọc tab theo dòng món & độ cay, xem nhanh thành phần & macro dinh dưỡng, công cụ tính nhanh Protein mỗi ngày.
- **Giỏ hàng trượt phải (Cart Drawer)**: Tự động theo dõi tiến độ **Freeship TP.HCM (500.000đ)** và ưu đãi **Mua 5 kg tặng 500 g · Mua 9 kg tặng 1 kg**.
- **Thanh toán ngay trên website (`/checkout`)**: Tính phí giao lạnh theo quận/huyện TP.HCM, chọn ngày & khung giờ giao, áp mã giảm giá (`WELCOME10`, `GIAM25K`), hỗ trợ COD và **Chuyển khoản VietQR** tự sinh mã QR.
- **Tra cứu đơn hàng (`/tra-cuu`)**: Theo dõi trạng thái bếp theo mã đơn (`VGT-...`) hoặc số điện thoại.
- **Trang quản trị (`/admin`)**: Quản lý đơn hàng, đổi trạng thái đơn/thanh toán, chỉnh sửa danh mục sản phẩm/giá bán và cấu hình tài khoản VietQR. Mật khẩu mặc định local: `viengatron2026` (đổi qua biến môi trường `ADMIN_PASSWORD`).

## Chạy local
```bash
npm install
npm run dev
```

Mở `http://localhost:3000` (Storefront) và `http://localhost:3000/admin` (Quản trị).
