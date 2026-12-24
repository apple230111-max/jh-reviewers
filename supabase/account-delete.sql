-- 탈퇴 전 확인: 처리 중인 일이 남아 있으면 탈퇴를 막고 이유를 알려 준다.
-- (대기 중인 출금·충전 신청이 지워지거나, 업체 공고가 주인 없는 회사 공고로 남는 일을 막음)
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.point_requests where user_id = me and status = '대기') then
    raise exception '처리 중인 출금·충전 신청이 있어요. 처리가 끝난 뒤 탈퇴해 주세요.';
  end if;
  if exists (select 1 from public.campaigns c where c.owner_id = me
             and c.review_status in ('검토중', '공개') and coalesce(c.review_due, c.announce, c.deadline) + 7 >= current_date) then
    raise exception '진행 중인 공고가 있어요. 공고를 내리거나 리뷰 기간이 끝난 뒤 탈퇴해 주세요.';
  end if;
  if exists (select 1 from public.applications a join public.campaigns c on c.id = a.campaign_id
             where c.owner_id = me and a.status = '선정' and coalesce(a.review_url, '') = '') then
    raise exception '리뷰를 기다리는 선정자가 있어요. 리뷰가 등록된 뒤 탈퇴해 주세요.';
  end if;
  if exists (select 1 from public.applications where user_id = me and status = '선정' and coalesce(review_url, '') = '') then
    raise exception '선정된 공고의 리뷰를 아직 등록하지 않았어요. 리뷰를 등록하거나 고객센터에 문의한 뒤 탈퇴해 주세요.';
  end if;
  -- 적립금 거래 기록은 5년 보관 (전자상거래법)
  insert into public.points_archive(id, user_id, user_name, amount, kind, memo, created_at)
    select l.id, l.user_id, coalesce(p.name, ''), l.amount, l.kind, l.memo, l.created_at
    from public.points_ledger l left join public.profiles p on p.id = l.user_id
    where l.user_id = me
  on conflict (id) do nothing;
  delete from auth.users where id = me;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 공고 사진: 한 장 10MB까지, 사진 파일만
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic']
  where id = 'campaign-images';
