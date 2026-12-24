-- 2026-12-24 홈 배너 광고 (사용자 요청). 관리자가 사진·링크를 올리고 노출·내리기. 운영 서버에 적용.
create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',          -- 광고 이름 (화면 읽기 프로그램용, 관리자 목록용)
  image_url text not null,
  link_url text not null default '',       -- 누르면 열 주소 (https만)
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  check (link_url = '' or link_url ~ '^https://')
);
alter table public.ads enable row level security;
create policy "ads read active" on public.ads for select using (active or public.is_admin());
create policy "ads admin" on public.ads for all using (public.is_admin()) with check (public.is_admin());
