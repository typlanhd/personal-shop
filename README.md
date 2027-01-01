# PERSONAL SHOP - ONLINE STORE (SOY)

Landing page bán hàng kèm trang quản trị, viết bằng HTML, CSS, JavaScript. Không cần backend, không cần build.

## Chạy thử
- Cách nhanh: mở `index.html` bằng trình duyệt.
- Khuyên dùng: trong thư mục này chạy `python -m http.server 8000`, rồi mở http://localhost:8000

Cần Internet để tải Font Awesome (biểu tượng), Google Fonts và GSAP (hiệu ứng) từ CDN.

## Quản trị
1. Bấm **Quản trị** (hoặc mở `admin.html`).
2. Lần đầu: tự tạo tài khoản, mật khẩu ít nhất 8 ký tự. Không có tài khoản mặc định.
3. Thêm, xem trước, sửa, xóa sản phẩm. Ảnh tải lên được tự thu nhỏ (tối đa 900px).

Quên mật khẩu (chỉ mất tài khoản, không mất sản phẩm): mở DevTools (F12) > Application/Storage > Local Storage, xóa khóa `soy_admin_v1`.

### Đưa thay đổi lên cho khách xem (quan trọng)
LocalStorage chỉ nằm trên trình duyệt của bạn. Sau khi sửa sản phẩm:
1. Admin > **Xuất bản**, tải về `published-data.js`.
2. Chép đè vào `js/published-data.js` (nếu trình duyệt đổi tên thành `published-data (1).js`, đổi lại đúng tên).
3. Tải web lên hosting lại.

Khách sẽ nhận dữ liệu mới khi tải lại trang. Nên dùng một trình duyệt cố định để quản trị.

## Những chỗ cần thay trước khi mở bán
| Nội dung | Vị trí |
|---|---|
| Facebook, địa chỉ, số Zalo | `SOY.CONFIG` trong `js/utils.js` (số điện thoại còn xuất hiện trong `index.html`) |
| Sản phẩm, giá, tồn kho mẫu | Trang Admin |
| Ảnh minh họa (banner, người bán, danh mục) | `assets/images/` |
| Danh mục | `CATEGORIES` trong `js/products.js` |
| Đánh giá khách hàng (đang là mẫu) | `REVIEWS` trong `js/main.js` và dòng ghi chú trong `index.html` |
| Câu chuyện, cam kết, đổi trả, bảo mật | `index.html`, `POLICIES` trong `js/main.js`, `WARRANTY` trong `js/products.js` |

## Triển khai lên Internet
- **Netlify**: vào app.netlify.com/drop, kéo thả thư mục `personal-shop`.
- **GitHub Pages**: đẩy code lên repo, Settings > Pages > chọn nhánh.
- **Vercel / Cloudflare Pages**: import repo, không cần lệnh build.

Sau khi có tên miền, nên thêm `og:image` (link tuyệt đối, ảnh PNG/JPG), `canonical` và sitemap.

## Cấu trúc
```
index.html            Trang khách hàng
admin.html            Trang quản trị
css/style.css         Giao diện chung, responsive, dark mode
css/admin.css         Giao diện quản trị
js/utils.js           Cấu hình, toast, hộp thoại, theme
js/published-data.js  Dữ liệu đã xuất bản
js/products.js        Danh mục, sản phẩm mẫu, lọc, sắp xếp
js/storage.js         LocalStorage, CRUD, đăng nhập
js/cart.js            Giỏ hàng
js/main.js            Giao diện khách, Zalo, form liên hệ
js/admin.js           Quản trị
assets/               Ảnh và biểu tượng
```
Các file JS dùng script thường (không dùng ES module) để mở trực tiếp bằng file vẫn chạy.

## Giới hạn của bản demo
- Đăng nhập Admin chạy hoàn toàn ở trình duyệt (lưu chuỗi băm PBKDF2, không lưu mật khẩu), **không phải bảo mật thật**. Ai cũng mở được `admin.html` và tạo tài khoản trên máy họ, nhưng chỉ đổi được dữ liệu trên máy đó.
- Zalo không hỗ trợ điền sẵn tin nhắn qua link `zalo.me`, nên web soạn tin để khách sao chép rồi dán.
- Không có thanh toán, không tự trừ tồn kho khi đặt hàng.
- LocalStorage chỉ khoảng 5MB. Nhiều ảnh thì dùng link ảnh https.
- Muốn nhiều người quản lý và đồng bộ tức thì: thay `js/storage.js` bằng API (Firebase, Supabase...) và chuyển sang đăng nhập phía máy chủ.
