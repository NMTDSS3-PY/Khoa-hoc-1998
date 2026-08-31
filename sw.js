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

// ============ NHẬN PUSH NOTIFICATION THẬT (kể cả khi app đang đóng) ============
self.addEventListener('push', (event) => {
  let data = { title: 'Thông báo mới', body: '' };
  try { data = event.data.json(); } catch(e) {}

  event.waitUntil(
    (async () => {
      // Hiện thông báo dạng banner trên điện thoại
      await self.registration.showNotification(data.title || 'Thông báo mới', {
        body: data.body || '',
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        data: { url: data.url || '/' }
      });

      // Hiện huy hiệu số đỏ trên icon app ngoài màn hình
      // Thử cả 2 chỗ mà API này có thể tồn tại, vì một số phiên bản Safari/iOS
      // chỉ hỗ trợ đúng 1 trong 2 chỗ (self.registration hoặc self.navigator).
      const count = (data.unreadCount != null) ? data.unreadCount : 1;
      try {
        if (count > 0) {
          if (self.registration && 'setAppBadge' in self.registration) {
            await self.registration.setAppBadge(count);
          } else if (self.navigator && 'setAppBadge' in self.navigator) {
            await self.navigator.setAppBadge(count);
          }
        } else {
          if (self.registration && 'clearAppBadge' in self.registration) {
            await self.registration.clearAppBadge();
          } else if (self.navigator && 'clearAppBadge' in self.navigator) {
            await self.navigator.clearAppBadge();
          }
        }
      } catch (e) {
        // Không throw ra ngoài — banner vẫn phải hiện được dù badge lỗi
      }
    })()
  );
});

// Khi người dùng bấm vào thông báo -> mở app lên
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
