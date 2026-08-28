-- Chay doan nay trong Supabase Dashboard > SQL Editor > Run
-- Tao bang luu lai "dang ky nhan thong bao" cua tung dien thoai/trinh duyet

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

-- Cho phep web (dung anon key) tu them dang ky moi, khong can dang nhap
alter table push_subscriptions enable row level security;

drop policy if exists "allow insert subscription" on push_subscriptions;
create policy "allow insert subscription"
  on push_subscriptions for insert
  to anon
  with check (true);

-- Khong cho phep anon doc/xoa bang nay (chi ham gui push moi duoc doc, dung service role key rieng)
