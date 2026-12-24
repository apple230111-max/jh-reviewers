-- 2026-12-24 첫 리뷰 1건 무료 (사용자 결정): 업체가 가입할 때 체크해서 신청하고, 관리자가 직접 진행한 뒤 '완료' 처리.
-- 첫 공고를 자동으로 무료 처리하던 기능은 끕니다.
alter table public.profiles add column if not exists free_review text not null default '' check (free_review in ('', '신청', '완료'));
alter table public.profiles add column if not exists free_review_at timestamptz;

-- 회원은 관리자·업체 승인·무료 완료를 스스로 바꿀 수 없음 (무료 1건은 ''→'신청'만)
create or replace function public.keep_admin_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.is_admin := old.is_admin;
    if new.biz_status is distinct from old.biz_status and not (new.biz_status = '신청' and old.biz_status in ('', '거절')) then
      new.biz_status := old.biz_status;
    end if;
    if new.free_review is distinct from old.free_review and not (new.free_review = '신청' and old.free_review = '') then
      new.free_review := old.free_review;
    end if;
    new.free_review_at := old.free_review_at;
  elsif new.free_review = '완료' and old.free_review is distinct from '완료' then
    new.free_review_at := now();
  end if;
  return new;
end $$;

-- 자동 무료 처리 끄기 (공고 비용 트리거는 아무것도 하지 않음)
create or replace function public.charge_campaign_fee() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  return new;
end $$;
