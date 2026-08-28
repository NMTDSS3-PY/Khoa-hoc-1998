// Service worker tối thiểu — chỉ để trình duyệt cho phép "Cài đặt ứng dụng" / "Thêm vào Màn hình chính",
// từ đó mới dùng được Badge API (huy hiệu số đỏ trên icon app ngoài màn hình).
// Không cache gì cả, không ảnh hưởng dữ liệu hay hoạt động của web.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Không can thiệp — để trình duyệt tự tải trực tiếp từ mạng như bình thường
});
