-- 1) 신청자 카드에 리뷰어 등급 표시용: 리뷰어별 완료한 리뷰 수
--    관리자, 또는 그 리뷰어가 (제3자 제공 동의하고) 신청한 공고의 업체만 볼 수 있다.
create or replace function public.reviewer_review_counts(uids uuid[])
returns table(user_id uuid, n int) language sql stable security definer set search_path = public as $$
  select a.user_id, count(*)::int from public.applications a
  where a.user_id = any(uids) and coalesce(a.review_url, '') <> ''
    and (public.is_admin() or exists (
      select 1 from public.applications x join public.campaigns c on c.id = x.campaign_id
      where x.user_id = a.user_id and c.owner_id = auth.uid() and x.biz_consent))
  group by a.user_id
$$;
revoke execute on function public.reviewer_review_counts(uuid[]) from public, anon;
grant execute on function public.reviewer_review_counts(uuid[]) to authenticated;

-- 2) 탈퇴 전에 막히는 이유가 있는지 먼저 확인 (없으면 null). 실제 탈퇴 함수도 같은 검사를 한 번 더 한다.
create or replace function public.my_leave_block()
returns text language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return 'not signed in'; end if;
  if exists (select 1 from public.point_requests where user_id = me and status = '대기') then
    return '처리 중인 출금·충전 신청이 있어요. 처리가 끝난 뒤 탈퇴해 주세요.'; end if;
  if exists (select 1 from public.campaigns c where c.owner_id = me
             and c.review_status in ('검토중', '공개') and coalesce(c.review_due, c.announce, c.deadline) + 7 >= current_date) then
    return '진행 중인 공고가 있어요. 공고를 내리거나 리뷰 기간이 끝난 뒤 탈퇴해 주세요.'; end if;
  if exists (select 1 from public.applications a join public.campaigns c on c.id = a.campaign_id
             where c.owner_id = me and a.status = '선정' and coalesce(a.review_url, '') = '') then
    return '리뷰를 기다리는 선정자가 있어요. 리뷰가 등록된 뒤 탈퇴해 주세요.'; end if;
  if exists (select 1 from public.applications where user_id = me and status = '선정' and coalesce(review_url, '') = '') then
    return '선정된 공고의 리뷰를 아직 등록하지 않았어요. 리뷰를 등록하거나 고객센터에 문의한 뒤 탈퇴해 주세요.'; end if;
  return null;
end $$;
revoke execute on function public.my_leave_block() from public, anon;
grant execute on function public.my_leave_block() to authenticated;

-- 3) 보안 진단 경고 정리: 잠금 함수 경로 고정
alter function public.lock_points_of(uuid) set search_path = public, pg_catalog;
