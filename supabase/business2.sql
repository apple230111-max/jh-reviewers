-- 2026-12-24 업체·리뷰어 보완. 운영 서버에 적용.
-- 1) 업체가 자기 공고의 신청자를 보고 직접 선정 (신청서에서 "업체에 정보 제공" 동의한 신청만)
-- 2) 업체가 리뷰 주소를 봄 (1번으로 함께 해결)
-- 3) 업체 가입 때 연락처·사업자등록번호
-- 4) 공고 비용: 관리자가 금액을 정해 두면, 업체 공고를 '공개'할 때 적립금에서 차감. 업체의 첫 공고 1건은 무료.
--    금액을 아직 정하지 않았으면 차감 없이 '미정'으로 표시 (관리자가 나중에 처리)
-- 5) 리뷰 보상: 관리자가 리뷰를 확인하고 한 번 눌러 지급 (두 번 지급되지 않음)
-- 6) 출금 계좌 기억: 회원 정보에 은행·계좌번호·예금주 저장

-- ---------- 컬럼 ----------
alter table public.applications add column if not exists biz_consent boolean not null default false;
alter table public.applications add column if not exists reward_amount integer not null default 0;
alter table public.applications add column if not exists rewarded_at timestamptz;
alter table public.profiles add column if not exists biz_no text not null default '';
alter table public.profiles add column if not exists bank text not null default '';
alter table public.profiles add column if not exists account_no text not null default '';
alter table public.profiles add column if not exists holder text not null default '';
alter table public.campaigns add column if not exists fee_status text not null default '' check (fee_status in ('', '무료', '차감', '미정'));
alter table public.campaigns add column if not exists fee_amount integer not null default 0;
alter table public.campaigns add column if not exists reward_points integer not null default 0 check (reward_points >= 0);

-- ---------- 앱 설정 (공고 1건 비용 등). 누구나 읽고 관리자만 바꿈 ----------
create table if not exists public.app_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
create policy "settings read" on public.app_settings for select using (true);
create policy "settings admin write" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());
insert into public.app_settings (key, value) values ('campaign_fee', '') on conflict (key) do nothing;

-- ---------- 업체가 자기 공고의 신청서를 보고 선정 ----------
create or replace function public.owns_campaign(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.campaigns c join public.profiles p on p.id = c.owner_id
                 where c.id = cid and c.owner_id = auth.uid() and p.biz_status = '승인');
$$;
create policy "applications business read" on public.applications for select
  using (biz_consent and public.owns_campaign(campaign_id));
create policy "applications business update" on public.applications for update
  using (biz_consent and public.owns_campaign(campaign_id)) with check (biz_consent and public.owns_campaign(campaign_id));

-- 신청자: 리뷰 주소만. 업체: 선정 상태만. 보상 기록은 관리자(지급 함수)만.
create or replace function public.guard_application() returns trigger
language plpgsql security definer set search_path = public as $$
declare s text;
begin
  if public.is_admin() then return new; end if;
  if old.user_id <> auth.uid() and public.owns_campaign(old.campaign_id) then
    s := new.status;
    new := old;
    new.status := s;
    return new;
  end if;
  new.status := old.status;
  new.campaign_id := old.campaign_id;
  new.user_id := old.user_id;
  new.biz_consent := old.biz_consent;
  new.reward_amount := old.reward_amount;
  new.rewarded_at := old.rewarded_at;
  if new.review_url is distinct from old.review_url then
    if old.status <> '선정' then new.review_url := old.review_url; end if;
    new.review_at := now();
  end if;
  return new;
end $$;

-- 업체가 고친 공고: 비용 기록과 보상 금액은 그대로 (관리자만 바꿈)
create or replace function public.guard_campaign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.review_status := '검토중';
    new.owner_id := auth.uid();
    new.review_note := '';
    if tg_op = 'INSERT' then
      new.fee_status := ''; new.fee_amount := 0; new.reward_points := 0;
    else
      new.fee_status := old.fee_status; new.fee_amount := old.fee_amount; new.reward_points := old.reward_points;
    end if;
  end if;
  return new;
end $$;

-- ---------- 공고 비용: 업체 공고가 처음 '공개'될 때 ----------
create or replace function public.charge_campaign_fee() returns trigger
language plpgsql security definer set search_path = public as $$
declare fee int; bal int; owner_biz boolean;
begin
  -- 공개는 관리자만 할 수 있음 (업체가 보낸 '공개'는 다음 트리거가 검토중으로 되돌림)
  if not public.is_admin() or new.review_status <> '공개' or old.review_status = '공개' or new.fee_status <> '' or new.owner_id is null then
    return new;
  end if;
  select (biz_status = '승인' and not is_admin) into owner_biz from public.profiles where id = new.owner_id;
  if not coalesce(owner_biz, false) then return new; end if;
  if not exists (select 1 from public.campaigns where owner_id = new.owner_id and id <> new.id and fee_status = '무료') then
    new.fee_status := '무료'; new.fee_amount := 0;
    return new;
  end if;
  select nullif(regexp_replace(value, '[^0-9]', '', 'g'), '')::int into fee from public.app_settings where key = 'campaign_fee';
  if coalesce(fee, 0) <= 0 then
    new.fee_status := '미정'; new.fee_amount := 0;
    return new;
  end if;
  select coalesce(sum(amount), 0) into bal from public.points_ledger where user_id = new.owner_id;
  if bal < fee then
    raise exception '업체 적립금이 부족해요. 필요 %원, 잔액 %원', fee, bal;
  end if;
  insert into public.points_ledger (user_id, amount, kind, memo) values (new.owner_id, -fee, '모집 사용', new.title);
  new.fee_status := '차감'; new.fee_amount := fee;
  return new;
end $$;
create trigger campaigns_fee before update on public.campaigns
  for each row execute function public.charge_campaign_fee();
revoke execute on function public.charge_campaign_fee() from public, anon, authenticated;

-- ---------- 리뷰 보상 지급 (관리자, 한 번만) ----------
create or replace function public.pay_review_reward(app uuid, amt int) returns void
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요.'; end if;
  if amt is null or amt <= 0 then raise exception '지급할 금액을 적어 주세요.'; end if;
  select ap.*, c.title into a from public.applications ap join public.campaigns c on c.id = ap.campaign_id where ap.id = app for update of ap;
  if not found then raise exception '신청서를 찾을 수 없어요.'; end if;
  if a.status <> '선정' or a.review_url is null then raise exception '리뷰가 등록된 선정 신청만 지급할 수 있어요.'; end if;
  if a.rewarded_at is not null then raise exception '이미 보상을 지급했어요.'; end if;
  insert into public.points_ledger (user_id, amount, kind, memo) values (a.user_id, amt, '리뷰 보상', a.title || ' 리뷰 보상');
  update public.applications set reward_amount = amt, rewarded_at = now() where id = app;
end $$;
revoke execute on function public.pay_review_reward(uuid, int) from public, anon;
grant execute on function public.pay_review_reward(uuid, int) to authenticated;
