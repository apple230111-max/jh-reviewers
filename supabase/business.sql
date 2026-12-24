-- 업체 회원: 광고주 입점 문의로 업체 신청 → 관리자 승인 → 승인된 업체는 공고를 올릴 수 있음.
-- 업체가 올린 공고는 '검토중'으로 저장되고, 관리자가 '공개'로 바꿔야 홈에 보입니다. 2026-12-24 운영 서버에 적용.

alter table public.profiles add column if not exists biz_status text not null default '' check (biz_status in ('', '신청', '승인', '거절'));
alter table public.profiles add column if not exists biz_name text not null default '';
alter table public.campaigns add column if not exists owner_id uuid references auth.users(id) on delete set null;
alter table public.campaigns add column if not exists review_status text not null default '공개' check (review_status in ('검토중', '공개', '반려'));

create or replace function public.is_business() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and biz_status = '승인');
$$;

-- 회원은 스스로 관리자나 '승인된 업체'가 될 수 없음 (업체 '신청'까지만 가능)
create or replace function public.keep_admin_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.is_admin := old.is_admin;
    if new.biz_status is distinct from old.biz_status and not (new.biz_status = '신청' and old.biz_status in ('', '거절')) then
      new.biz_status := old.biz_status;
    end if;
  end if;
  return new;
end $$;

-- 업체가 올린 공고는 항상 검토중, 올린 사람은 본인
create or replace function public.guard_campaign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.review_status := '검토중';
    new.owner_id := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists campaigns_guard on public.campaigns;
create trigger campaigns_guard before insert or update on public.campaigns
  for each row execute function public.guard_campaign();
revoke execute on function public.guard_campaign() from public, anon, authenticated;

alter policy "campaigns read" on public.campaigns using (review_status = '공개' or owner_id = auth.uid() or public.is_admin());
drop policy if exists "campaigns business insert" on public.campaigns;
create policy "campaigns business insert" on public.campaigns for insert with check (public.is_business() and owner_id = auth.uid());
drop policy if exists "campaigns business update" on public.campaigns;
create policy "campaigns business update" on public.campaigns for update using (owner_id = auth.uid() and review_status in ('검토중', '반려') and public.is_business());

drop policy if exists "campaign images business write" on storage.objects;
create policy "campaign images business write" on storage.objects for insert
  with check (bucket_id = 'campaign-images' and public.is_business());

-- 신청은 공개된 공고에만
alter policy "applications insert" on public.applications
  with check (user_id = auth.uid() and status = '접수'
    and exists (select 1 from public.campaigns c where c.id = campaign_id and c.deadline >= current_date and c.review_status = '공개'));

-- 관리자가 업체 신청을 승인·거절할 수 있게
drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles for update using (public.is_admin()) with check (public.is_admin());

-- 2026-12-24 추가: 반려 사유, 업체가 자기 공고 수정(다시 검토) · 신청자 없는 공고 내리기
alter table public.campaigns add column if not exists review_note text not null default '';
create or replace function public.guard_campaign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.review_status := '검토중';
    new.owner_id := auth.uid();
    new.review_note := '';
  end if;
  return new;
end $$;
alter policy "campaigns business update" on public.campaigns using (owner_id = auth.uid() and public.is_business());
drop policy if exists "campaigns business delete" on public.campaigns;
-- 업체는 신청서를 볼 수 없어서(RLS) 신청 여부는 security definer 함수로 확인
create or replace function public.campaign_has_applications(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.applications where campaign_id = cid);
$$;
create policy "campaigns business delete" on public.campaigns for delete using (
  owner_id = auth.uid() and public.is_business() and not public.campaign_has_applications(id));
