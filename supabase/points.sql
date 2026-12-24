-- 적립금(충전·출금) 1단계: 실제 돈은 계좌이체로 오가고, 관리자가 확인한 뒤 앱에 기록합니다.
-- 앱 안 결제(카드·간편결제)는 없습니다. 2026-12-24 운영 서버에 적용함.

-- 적립금 장부: 한 줄이 한 번의 증감. 잔액 = amount 합계. 관리자(또는 아래 함수)만 기록합니다.
create table if not exists public.points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null check (amount <> 0),
  kind text not null check (kind in ('충전','출금','리뷰 보상','모집 사용','무료 제공','조정')),
  memo text not null default '',
  request_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists points_ledger_user on public.points_ledger(user_id, created_at desc);

-- 충전·출금 신청: 회원이 만들고, 관리자가 입금(또는 송금)을 확인한 뒤 완료 처리합니다.
create table if not exists public.point_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('충전','출금')),
  amount integer not null check (amount >= 1000 and amount <= 10000000),
  depositor text not null default '',      -- 충전: 입금자명
  bank text not null default '',           -- 출금: 은행
  account text not null default '',        -- 출금: 계좌번호
  holder text not null default '',         -- 출금: 예금주
  status text not null default '대기' check (status in ('대기','완료','거절')),
  admin_memo text not null default '',
  created_at timestamptz not null default now(),
  done_at timestamptz
);

create or replace function public.my_balance() returns integer
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(amount), 0)::int from public.points_ledger where user_id = auth.uid();
$$;

-- 신청 검사: 출금은 잔액(대기 중인 출금 포함) 안에서만. 회원은 상태를 바꿀 수 없음.
create or replace function public.guard_point_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare bal int; pending int;
begin
  if tg_op = 'INSERT' then
    new.status := '대기'; new.done_at := null; new.admin_memo := '';
    if new.type = '충전' and not (public.is_business() or public.is_admin()) then
      raise exception '충전은 승인된 업체 회원만 할 수 있어요.';  -- 리뷰어는 출금만 (2026-12-24 사용자 결정, is_business는 business.sql)
    end if;
    if new.type = '출금' then
      if new.amount < 10000 then raise exception '출금은 1만 원 이상부터 신청할 수 있어요.'; end if;
      if new.bank = '' or new.account = '' or new.holder = '' then raise exception '출금 계좌를 입력해 주세요.'; end if;
      select coalesce(sum(amount),0) into bal from points_ledger where user_id = new.user_id;
      select coalesce(sum(amount),0) into pending from point_requests where user_id = new.user_id and type = '출금' and status = '대기';
      if new.amount > bal - pending then raise exception '출금할 수 있는 적립금보다 많아요.'; end if;
    end if;
    return new;
  end if;
  if not public.is_admin() then raise exception '관리자만 처리할 수 있어요.'; end if;
  if old.status <> '대기' then raise exception '이미 처리된 신청이에요.'; end if;
  if new.status = '완료' then
    new.done_at := now();
    insert into points_ledger(user_id, amount, kind, memo, request_id)
      values (old.user_id, case when old.type = '충전' then old.amount else -old.amount end, old.type, new.admin_memo, old.id);
  elsif new.status = '거절' then
    new.done_at := now();
  end if;
  new.user_id := old.user_id; new.type := old.type; new.amount := old.amount;
  return new;
end $$;
drop trigger if exists point_requests_guard on public.point_requests;
create trigger point_requests_guard before insert or update on public.point_requests
  for each row execute function public.guard_point_request();
revoke execute on function public.guard_point_request() from public, anon, authenticated;

alter table public.points_ledger enable row level security;
alter table public.point_requests enable row level security;
drop policy if exists "ledger read" on public.points_ledger;
create policy "ledger read" on public.points_ledger for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "ledger admin write" on public.points_ledger;
create policy "ledger admin write" on public.points_ledger for insert with check (public.is_admin());
drop policy if exists "preq read" on public.point_requests;
create policy "preq read" on public.point_requests for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "preq insert" on public.point_requests;
create policy "preq insert" on public.point_requests for insert with check (user_id = auth.uid());
drop policy if exists "preq admin update" on public.point_requests;
create policy "preq admin update" on public.point_requests for update using (public.is_admin());

-- 탈퇴해도 적립금 거래 기록은 5년 보관 (전자상거래법). 2026-12-24 적용
create table if not exists public.points_archive (
  id uuid primary key,
  user_id uuid not null,
  user_name text not null default '',
  amount integer not null,
  kind text not null,
  memo text not null default '',
  created_at timestamptz not null,
  archived_at timestamptz not null default now()
);
alter table public.points_archive enable row level security;
drop policy if exists "archive admin read" on public.points_archive;
create policy "archive admin read" on public.points_archive for select using (public.is_admin());

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.points_archive(id, user_id, user_name, amount, kind, memo, created_at)
    select l.id, l.user_id, coalesce(p.name, ''), l.amount, l.kind, l.memo, l.created_at
    from public.points_ledger l left join public.profiles p on p.id = l.user_id
    where l.user_id = auth.uid()
  on conflict (id) do nothing;
  delete from auth.users where id = auth.uid();
end $$;
