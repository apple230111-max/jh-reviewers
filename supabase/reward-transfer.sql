-- 2026-12-24 공고 적립금 방식 변경 (사용자 요청). 운영 서버에 적용.
-- 업체가 공고를 올릴 때 리뷰어 1명에게 줄 적립금(reward_points)을 정하고,
-- 리뷰어를 '선정'하면 그 금액이 업체 적립금에서 리뷰어 적립금으로 넘어갑니다.
-- 선정을 취소하면(리뷰 등록 전, 리뷰어가 아직 출금하지 않았을 때만) 되돌립니다.
-- 관리자가 정하는 고정 공고 비용(app_settings.campaign_fee)은 쓰지 않습니다(비워 둠).

-- 업체가 공고에 적립금을 정할 수 있게 (비용 기록만 관리자 전용으로 유지)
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
    end if;
  end if;
  return new;
end $$;

create or replace function public.transfer_review_reward() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record; owner_biz boolean; bal int; pend int; amt int;
begin
  select id, title, owner_id, reward_points into c from public.campaigns where id = new.campaign_id;
  -- 선정: 업체 → 리뷰어
  if new.status = '선정' and old.status <> '선정' and new.rewarded_at is null then
    select (biz_status = '승인' and not is_admin) into owner_biz from public.profiles where id = c.owner_id;
    if not coalesce(owner_biz, false) or coalesce(c.reward_points, 0) <= 0 then return new; end if;
    amt := c.reward_points;
    select coalesce(sum(amount), 0) into bal from public.points_ledger where user_id = c.owner_id;
    select coalesce(sum(amount), 0) into pend from public.point_requests where user_id = c.owner_id and type = '출금' and status = '대기';
    if bal - pend < amt then
      raise exception '업체 적립금이 부족해요. 리뷰어 1명에 %원이 필요하고, 쓸 수 있는 잔액은 %원이에요. 충전 후 다시 선정해 주세요.', amt, bal - pend;
    end if;
    insert into public.points_ledger (user_id, amount, kind, memo) values
      (c.owner_id, -amt, '모집 사용', c.title || ' · ' || new.name || '님 선정'),
      (new.user_id, amt, '리뷰 보상', c.title || ' 선정 적립금');
    new.reward_amount := amt; new.rewarded_at := now();
    return new;
  end if;
  -- 선정 취소: 리뷰어 → 업체 (업체가 넘긴 적립금만)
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
-- applications_guard 다음에 실행되도록 이름 순서(guard < reward)
create trigger applications_reward before update on public.applications
  for each row execute function public.transfer_review_reward();
revoke execute on function public.transfer_review_reward() from public, anon, authenticated;
