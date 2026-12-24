-- 2026-12-24 리뷰 등록 전에는 그 공고에서 받은 적립금 출금 막기 (사용자 결정). 운영 서버에 적용.
-- 묶인 금액 = 선정되어 업체 적립금을 받았지만 아직 리뷰를 등록하지 않은 신청의 적립금 합계
create or replace function public.locked_points(uid uuid) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(reward_amount), 0)::int from public.applications
  where user_id = uid and status = '선정' and rewarded_at is not null and review_url is null;
$$;
revoke execute on function public.locked_points(uuid) from public, anon, authenticated;

-- 내가 지금 출금할 수 있는 금액 (잔액 - 처리 중 출금 - 리뷰 전 적립금)
create or replace function public.my_withdrawable() returns integer
language sql stable security definer set search_path = public as $$
  select (coalesce((select sum(amount) from public.points_ledger where user_id = auth.uid()), 0)
        - coalesce((select sum(amount) from public.point_requests where user_id = auth.uid() and type = '출금' and status = '대기'), 0)
        - public.locked_points(auth.uid()))::int;
$$;
grant execute on function public.my_withdrawable() to authenticated;

create or replace function public.guard_point_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare bal int; pending int; locked int;
begin
  if tg_op = 'INSERT' then
    new.status := '대기'; new.done_at := null; new.admin_memo := '';
    if new.type = '충전' and not (public.is_business() or public.is_admin()) then
      raise exception '충전은 승인된 업체 회원만 할 수 있어요.';
    end if;
    if new.type = '출금' then
      if new.amount < 10000 then raise exception '출금은 1만 원 이상부터 신청할 수 있어요.'; end if;
      if new.bank = '' or new.account = '' or new.holder = '' then raise exception '출금 계좌를 입력해 주세요.'; end if;
      select coalesce(sum(amount),0) into bal from points_ledger where user_id = new.user_id;
      select coalesce(sum(amount),0) into pending from point_requests where user_id = new.user_id and type = '출금' and status = '대기';
      locked := public.locked_points(new.user_id);
      if new.amount > bal - pending - locked then
        if locked > 0 then raise exception '리뷰를 등록하기 전인 적립금 %원은 출금할 수 없어요. 지금 출금할 수 있는 금액은 %원이에요.', locked, greatest(bal - pending - locked, 0); end if;
        raise exception '출금할 수 있는 적립금보다 많아요.';
      end if;
    end if;
    return new;
  end if;
  if not public.is_admin() then raise exception '관리자만 처리할 수 있어요.'; end if;
  if old.status <> '대기' then raise exception '이미 처리된 신청이에요.'; end if;
  if new.status = '완료' then
    if old.type = '출금' then
      select coalesce(sum(amount),0) into bal from points_ledger where user_id = old.user_id;
      if old.amount > bal - public.locked_points(old.user_id) then
        raise exception '이 회원의 출금 가능 금액이 부족해요(리뷰 전 적립금 포함). 거절하거나 리뷰 등록 후 처리해 주세요.';
      end if;
    end if;
    new.done_at := now();
    insert into points_ledger(user_id, amount, kind, memo, request_id)
      values (old.user_id, case when old.type = '충전' then old.amount else -old.amount end, old.type, new.admin_memo, old.id);
  elsif new.status = '거절' then
    new.done_at := now();
  end if;
  new.user_id := old.user_id; new.type := old.type; new.amount := old.amount;
  return new;
end $$;

-- 이미 적립금을 넘긴 리뷰어가 있으면 업체가 1명 적립금을 바꿀 수 없음
create or replace function public.guard_campaign() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.review_status := '검토중';
    new.owner_id := auth.uid();
    new.review_note := '';
    if tg_op = 'INSERT' then
      new.fee_status := ''; new.fee_amount := 0;
    else
      new.fee_status := old.fee_status; new.fee_amount := old.fee_amount;
      if exists (select 1 from public.applications where campaign_id = old.id and rewarded_at is not null) then
        new.reward_points := old.reward_points;
      end if;
    end if;
  end if;
  return new;
end $$;
