-- 2026-12-24 업체 공고 적립금 미리 묶어 두기 (사용자 결정). 운영 서버에 적용.
-- 묶인 금액 = 업체의 각 공고에 대해 (1명 적립금 × 모집 인원 - 이미 리뷰어에게 넘긴 금액)
-- 묶이는 공고: 검토중·공개 상태이고, 선정 발표일(없으면 신청 마감일) + 7일이 지나지 않은 공고
-- 풀리는 때: 반려되면, 공고를 내리면(삭제), 선정 발표일(없으면 마감일)로부터 7일이 지나면, 모두 선정하면(묶인 금액이 0)
create or replace function public.campaign_hold(cid uuid) returns integer
language sql stable security definer set search_path = public as $$
  select greatest(coalesce(c.reward_points, 0) * c.slots
         - coalesce((select sum(a.reward_amount) from public.applications a where a.campaign_id = c.id and a.rewarded_at is not null), 0), 0)::int
  from public.campaigns c
  where c.id = cid and c.review_status in ('검토중', '공개') and coalesce(c.announce, c.deadline) + 7 >= current_date;
$$;
create or replace function public.reserved_points(uid uuid, except_cid uuid default null) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(public.campaign_hold(c.id)), 0)::int from public.campaigns c
  where c.owner_id = uid and (except_cid is null or c.id <> except_cid);
$$;
revoke execute on function public.campaign_hold(uuid) from public, anon, authenticated;
revoke execute on function public.reserved_points(uuid, uuid) from public, anon, authenticated;

create or replace function public.my_reserved() returns integer
language sql stable security definer set search_path = public as $$ select public.reserved_points(auth.uid()); $$;
grant execute on function public.my_reserved() to authenticated;

create or replace function public.my_withdrawable() returns integer
language sql stable security definer set search_path = public as $$
  select (coalesce((select sum(amount) from public.points_ledger where user_id = auth.uid()), 0)
        - coalesce((select sum(amount) from public.point_requests where user_id = auth.uid() and type = '출금' and status = '대기'), 0)
        - public.locked_points(auth.uid()) - public.reserved_points(auth.uid()))::int;
$$;

-- 업체가 공고를 올리거나 고칠 때: 필요한 금액을 묶을 수 있어야 함
create or replace function public.guard_campaign() returns trigger
language plpgsql security definer set search_path = public as $$
declare bal int; pend int; other int; given int; need int;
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
    if coalesce(new.reward_points, 0) > 0 then
      select coalesce(sum(amount), 0) into bal from public.points_ledger where user_id = new.owner_id;
      select coalesce(sum(amount), 0) into pend from public.point_requests where user_id = new.owner_id and type = '출금' and status = '대기';
      other := public.reserved_points(new.owner_id, new.id);
      given := case when tg_op = 'INSERT' then 0 else coalesce((select sum(reward_amount) from public.applications where campaign_id = new.id and rewarded_at is not null), 0) end;
      need := greatest(new.reward_points * new.slots - given, 0);
      if bal - pend - other < need then
        raise exception '적립금이 부족해요. 이 공고에 %원(1명 %원 × %명)이 필요하고, 쓸 수 있는 잔액은 %원이에요. 먼저 충전해 주세요.', need, new.reward_points, new.slots, greatest(bal - pend - other, 0);
      end if;
    end if;
  end if;
  return new;
end $$;

-- 선정할 때: 이 공고에 묶인 금액에서 넘김 (다른 공고에 묶인 금액은 건드리지 않음)
create or replace function public.transfer_review_reward() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record; owner_biz boolean; bal int; pend int; amt int; other int;
begin
  select id, title, owner_id, reward_points into c from public.campaigns where id = new.campaign_id;
  if new.status = '선정' and old.status <> '선정' and new.rewarded_at is null then
    select (biz_status = '승인' and not is_admin) into owner_biz from public.profiles where id = c.owner_id;
    if not coalesce(owner_biz, false) or coalesce(c.reward_points, 0) <= 0 then return new; end if;
    amt := c.reward_points;
    select coalesce(sum(amount), 0) into bal from public.points_ledger where user_id = c.owner_id;
    select coalesce(sum(amount), 0) into pend from public.point_requests where user_id = c.owner_id and type = '출금' and status = '대기';
    other := public.reserved_points(c.owner_id, c.id);
    if bal - pend - other < amt then
      raise exception '업체 적립금이 부족해요. 리뷰어 1명에 %원이 필요하고, 쓸 수 있는 잔액은 %원이에요. 충전 후 다시 선정해 주세요.', amt, greatest(bal - pend - other, 0);
    end if;
    insert into public.points_ledger (user_id, amount, kind, memo) values
      (c.owner_id, -amt, '모집 사용', c.title || ' · ' || new.name || '님 선정'),
      (new.user_id, amt, '리뷰 보상', c.title || ' 선정 적립금');
    new.reward_amount := amt; new.rewarded_at := now();
    return new;
  end if;
  if old.status = '선정' and new.status <> '선정' and old.rewarded_at is not null and c.owner_id is not null
     and exists (select 1 from public.points_ledger where user_id = c.owner_id and kind = '모집 사용' and memo = c.title || ' · ' || old.name || '님 선정') then
    if old.review_url is not null then
      raise exception '리뷰를 등록한 리뷰어는 선정을 취소할 수 없어요. 관리자에게 문의해 주세요.';
    end if;
    select coalesce(sum(amount), 0) into bal from public.points_ledger where user_id = new.user_id;
    select coalesce(sum(amount), 0) into pend from public.point_requests where user_id = new.user_id and type = '출금' and status = '대기';
    if bal - pend < old.reward_amount then
      raise exception '리뷰어가 이미 적립금을 출금해서 선정을 취소할 수 없어요. 관리자에게 문의해 주세요.';
    end if;
    insert into public.points_ledger (user_id, amount, kind, memo) values
      (new.user_id, -old.reward_amount, '조정', c.title || ' 선정 취소'),
      (c.owner_id, old.reward_amount, '조정', c.title || ' · ' || old.name || '님 선정 취소 환급');
    new.reward_amount := 0; new.rewarded_at := null;
  end if;
  return new;
end $$;

-- 출금: 리뷰 전 적립금과 공고에 묶인 금액은 출금할 수 없음
create or replace function public.guard_point_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare bal int; pending int; locked int; held int;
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
      held := public.reserved_points(new.user_id);
      if new.amount > bal - pending - locked - held then
        if held > 0 then raise exception '모집 중인 공고에 묶인 적립금 %원은 출금할 수 없어요. 지금 출금할 수 있는 금액은 %원이에요.', held, greatest(bal - pending - locked - held, 0); end if;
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
      if old.amount > bal - public.locked_points(old.user_id) - public.reserved_points(old.user_id) then
        raise exception '이 회원의 출금 가능 금액이 부족해요(리뷰 전 적립금, 공고에 묶인 금액 포함). 거절하거나 나중에 처리해 주세요.';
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
