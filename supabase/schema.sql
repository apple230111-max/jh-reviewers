-- 제이에이치 리뷰어스 데이터베이스
-- Supabase 대시보드 > SQL Editor 에 이 파일 내용을 그대로 붙여 넣고 Run 하세요.

create extension if not exists pgcrypto;

-- 회원 정보 ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text default '',
  phone text default '',
  blog text default '',
  insta text default '',
  addr text default '',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 회원이 스스로 관리자가 되지 못하게 막기
create or replace function public.keep_admin_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_admin is distinct from old.is_admin and not public.is_admin() then
    new.is_admin := old.is_admin;
  end if;
  return new;
end $$;
drop trigger if exists profiles_keep_admin on public.profiles;
create trigger profiles_keep_admin before update on public.profiles
  for each row execute function public.keep_admin_flag();

-- 모집 공고 ------------------------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('방문형','배송형','기자단')),
  title text not null,
  brand text default '',
  category text not null default '기타',
  area text not null default '전국',
  region text default '',
  channels text[] not null default '{블로그}',
  slots int not null check (slots > 0),
  value int not null default 0,
  deadline date not null,
  announce date,
  use_until date,
  review_due date,
  reward text default '',
  mission text default '',
  keywords text[] not null default '{}',
  image_url text,
  created_at timestamptz not null default now()
);

-- 신청 ----------------------------------------------------------------
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  phone text not null,
  blog text default '',
  insta text default '',
  addr text default '',
  visitors int,
  message text default '',
  status text not null default '접수' check (status in ('접수','선정','미선정')),
  review_url text,
  review_at timestamptz,
  created_at timestamptz not null default now(),
  unique (campaign_id, user_id)
);

-- 신청자는 선정 결과를 바꿀 수 없고, 리뷰 주소만 등록할 수 있게
create or replace function public.guard_application() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.status := old.status;
    new.campaign_id := old.campaign_id;
    new.user_id := old.user_id;
    if new.review_url is distinct from old.review_url then
      if old.status <> '선정' then new.review_url := old.review_url; end if;
      new.review_at := now();
    end if;
  end if;
  return new;
end $$;
drop trigger if exists applications_guard on public.applications;
create trigger applications_guard before update on public.applications
  for each row execute function public.guard_application();

-- 공고별 신청 수 (개인정보 없이 숫자만 공개)
create or replace function public.campaign_counts()
returns table (campaign_id uuid, n bigint)
language sql stable security definer set search_path = public as $$
  select campaign_id, count(*) from public.applications group by campaign_id
$$;

-- 찜 ------------------------------------------------------------------
create table if not exists public.likes (
  user_id uuid not null references auth.users on delete cascade,
  campaign_id uuid not null references public.campaigns on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, campaign_id)
);

-- 공지 ----------------------------------------------------------------
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text default '',
  banner boolean not null default false,
  created_at timestamptz not null default now()
);

-- 광고주 입점 문의 ----------------------------------------------------
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  company text not null,
  person text not null,
  phone text not null,
  category text default '',
  kind text default '',
  message text default '',
  created_at timestamptz not null default now()
);

-- 회원 탈퇴 (앱 안에서 탈퇴: 애플 심사 필수 항목) ---------------------
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 접근 권한 (RLS) -----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.applications enable row level security;
alter table public.likes enable row level security;
alter table public.notices enable row level security;
alter table public.inquiries enable row level security;

drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles self write" on public.profiles;
create policy "profiles self write" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "profiles self insert" on public.profiles;
create policy "profiles self insert" on public.profiles for insert with check (id = auth.uid());

drop policy if exists "campaigns read" on public.campaigns;
create policy "campaigns read" on public.campaigns for select using (true);
drop policy if exists "campaigns admin" on public.campaigns;
create policy "campaigns admin" on public.campaigns for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "applications read" on public.applications;
create policy "applications read" on public.applications for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "applications insert" on public.applications;
create policy "applications insert" on public.applications for insert
  with check (user_id = auth.uid() and status = '접수'
    and exists (select 1 from public.campaigns c where c.id = campaign_id and c.deadline >= current_date));
drop policy if exists "applications update" on public.applications;
create policy "applications update" on public.applications for update using (user_id = auth.uid() or public.is_admin());
drop policy if exists "applications delete" on public.applications;
create policy "applications delete" on public.applications for delete using (public.is_admin());
drop policy if exists "applications cancel own" on public.applications;
create policy "applications cancel own" on public.applications for delete using (user_id = auth.uid() and status = '접수');

drop policy if exists "likes own" on public.likes;
create policy "likes own" on public.likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "notices read" on public.notices;
create policy "notices read" on public.notices for select using (true);
drop policy if exists "notices admin" on public.notices;
create policy "notices admin" on public.notices for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "inquiries insert" on public.inquiries;
create policy "inquiries insert" on public.inquiries for insert with check (user_id = auth.uid());
drop policy if exists "inquiries admin" on public.inquiries;
create policy "inquiries admin" on public.inquiries for select using (public.is_admin());

-- 공고 사진 저장소 ----------------------------------------------------
insert into storage.buckets (id, name, public) values ('campaign-images', 'campaign-images', true)
  on conflict (id) do nothing;
drop policy if exists "campaign images admin write" on storage.objects;
create policy "campaign images admin write" on storage.objects for insert
  with check (bucket_id = 'campaign-images' and public.is_admin());
drop policy if exists "campaign images admin delete" on storage.objects;
create policy "campaign images admin delete" on storage.objects for delete
  using (bucket_id = 'campaign-images' and public.is_admin());

-- 관리자 지정: 대표님이 앱에 한 번 로그인한 뒤, 아래 줄의 이메일 대신
-- Authentication > Users 에서 본인 계정의 User UID 를 넣어 실행하세요.
-- update public.profiles set is_admin = true where id = '여기에-User-UID';
