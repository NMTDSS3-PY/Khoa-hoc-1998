// File này chạy trên máy chủ Vercel (không chạy trên trình duyệt).
// Nhiệm vụ: khi Supabase báo có thông báo mới, hàm này gửi Push tới tất cả điện thoại đã đăng ký.

const webpush = require('web-push');
const { createClient } = require('@supabase/supabase-js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ chấp nhận POST' });
  }

  // Kiểm tra "mật khẩu bí mật" để chỉ Supabase mới gọi được hàm này, người ngoài không gọi được
  const secret = req.headers['x-webhook-secret'];
  if (secret !== process.env.WEBHOOK_SECRET) {
    return res.status(401).json({ error: 'Không có quyền' });
  }

  const payload = req.body;
  const record = payload && payload.record;
  if (!record) {
    return res.status(400).json({ error: 'Thiếu dữ liệu thông báo' });
  }

  webpush.setVapidDetails(
    'mailto:admin@example.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { data: subs, error } = await supabase.from('push_subscriptions').select('*');
  if (error) {
    return res.status(500).json({ error: 'Không đọc được danh sách đăng ký' });
  }

  const title = record.tieu_de || 'Thông báo mới';
  const body = record.noi_dung ? String(record.noi_dung).slice(0, 120) : '';
  const notifPayload = JSON.stringify({ title, body, url: '/' });

  const results = await Promise.allSettled(
    (subs || []).map((s) =>
      webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        notifPayload
      ).catch(async (err) => {
        // Nếu điện thoại đã gỡ đăng ký / hết hạn (mã lỗi 410/404) -> xoá khỏi danh sách cho gọn
        if (err.statusCode === 410 || err.statusCode === 404) {
          await supabase.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        }
        throw err;
      })
    )
  );

  const sent = results.filter(r => r.status === 'fulfilled').length;
  return res.status(200).json({ sent, total: subs ? subs.length : 0 });
};
