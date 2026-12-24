-- 적립금 동시 처리 막기: 같은 회원의 적립금을 바꾸는 요청(선정·선정 취소, 출금·충전 신청과 처리,
-- 공고 등록·수정 때 잔액 확인)은 한 번에 하나씩만 처리되게 줄 세운다.
-- 트리거 이름이 a0_ 로 시작해서 기존 검사 트리거보다 먼저 실행된다(이름 순서).
create or replace function public.lock_points_of(uid uuid) returns void
language sql as $$ select pg_advisory_xact_lock(7301, hashtext(uid::text)) where uid is not null $$;

create or replace function public.lock_application_points() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; a uuid; b uuid;
begin
  select owner_id into owner from public.campaigns where id = new.campaign_id;
  -- 두 사람을 늘 같은 순서로 잠가서 서로 기다리다 멈추는 일을 막는다
  if owner is null or owner = new.user_id then
    perform public.lock_points_of(new.user_id);
  else
    if owner::text < new.user_id::text then a := owner; b := new.user_id; else a := new.user_id; b := owner; end if;
    perform public.lock_points_of(a);
    perform public.lock_points_of(b);
  end if;
  return new;
end $$;

create or replace function public.lock_owner_points() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.lock_points_of(new.owner_id); return new; end $$;

create or replace function public.lock_request_points() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.lock_points_of(new.user_id); return new; end $$;

create trigger a0_lock_points before update on public.applications
  for each row execute function public.lock_application_points();
create trigger a0_lock_points before insert or update on public.campaigns
  for each row execute function public.lock_owner_points();
create trigger a0_lock_points before insert or update on public.point_requests
  for each row execute function public.lock_request_points();

-- 트리거 전용 함수는 앱에서 직접 부를 일이 없으니 실행 권한을 닫는다(보안 진단 경고 정리)
revoke execute on function public.lock_points_of(uuid) from public, anon, authenticated;
revoke execute on function public.lock_application_points() from public, anon, authenticated;
revoke execute on function public.lock_owner_points() from public, anon, authenticated;
revoke execute on function public.lock_request_points() from public, anon, authenticated;
revoke execute on function public.guard_application() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.keep_admin_flag() from public, anon, authenticated;
revoke execute on function public.transfer_review_reward() from public, anon, authenticated;
revoke execute on function public.guard_campaign() from public, anon, authenticated;
revoke execute on function public.guard_point_request() from public, anon, authenticated;
revoke execute on function public.charge_campaign_fee() from public, anon, authenticated;
-- 로그인 안 한 사람에게는 필요 없는 함수
revoke execute on function public.my_reserved() from public, anon;
revoke execute on function public.my_withdrawable() from public, anon;
