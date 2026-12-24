import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { ApplicantCard } from '../components/ApplicantCard';
import { Box, Empty, Muted } from '../components/ui';
import type { Application } from '../lib/data';
import { dday, md } from '../lib/data';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';

/** 업체가 자기 공고의 신청자를 보고 선정하는 화면 */
export default function BizApplicants() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ownCampaigns, isAdmin, refresh } = useStore();
  const c = ownCampaigns.find((x) => x.id === id);
  const [apps, setApps] = useState<Application[] | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('applications').select('*').eq('campaign_id', id).order('created_at', { ascending: true });
    setApps((data as Application[]) ?? []);
  }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!c) return <Empty text="내 공고만 볼 수 있어요." />;
  const sel = (apps ?? []).filter((a) => a.status === '선정').length;
  const done = (apps ?? []).filter((a) => a.review_url).length;
  const given = (apps ?? []).reduce((s, a) => s + (a.rewarded_at ? a.reward_amount ?? 0 : 0), 0);
  const hold = c.reward_points && c.review_status !== '반려' ? Math.max(c.reward_points * c.slots - given, 0) : 0;
  const late = (apps ?? []).filter((a) => a.status === '선정' && !a.review_url && (dday(c.review_due) ?? 0) < 0).length;
  const upd = (n: Application) => { setApps((L) => (L ?? []).map((x) => (x.id === n.id ? n : x))); refresh(); };

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <Box title={c.title}>
        <Muted>모집 {c.slots}명 · 선정 {sel}명 · 리뷰 완료 {done}명</Muted>
        <Muted>신청 마감 {md(c.deadline)}{c.announce ? ` · 선정 발표 ${md(c.announce)}` : ''}{c.review_due ? ` · 리뷰 마감 ${md(c.review_due)}` : ''}</Muted>
        {hold ? <Muted>이 공고에 묶인 적립금 {hold.toLocaleString('ko-KR')}원 · 선정하면 여기서 넘어가고, 남은 금액은 선정 발표일 7일 뒤에 풀려요</Muted> : null}
        {late ? <Text style={{ color: t.red, marginTop: 6, fontWeight: '700' }}>리뷰 마감이 지난 리뷰어가 {late}명 있어요.</Text> : null}
        {sel > c.slots ? <Text style={{ color: t.red, marginTop: 6 }}>모집 인원보다 {sel - c.slots}명 더 선정했어요.</Text> : null}
        <Text style={{ color: t.mute, marginTop: 8, fontSize: 14 }}>
          신청자를 보고 선정 또는 미선정을 눌러 주세요. 결과는 리뷰어에게 바로 알림으로 보여요. 신청자의 연락처와 주소는 체험 진행에만 써 주세요.{c.reward_points ? `\n\n선정하면 ${c.reward_points.toLocaleString('ko-KR')}원이 내 적립금에서 리뷰어에게 넘어가요. 리뷰 등록 전이면 선정을 취소해 되돌릴 수 있어요.` : ''}
        </Text>
      </Box>
      <Box title={`신청자 ${apps?.length ?? 0}명`}>
        {apps === null ? <Muted>불러오는 중이에요…</Muted>
          : apps.length ? apps.map((a) => <ApplicantCard key={a.id} a={a} c={c} canPay={isAdmin} onChange={upd} />)
          : <Muted>아직 신청자가 없어요.</Muted>}
        <Muted style={{ marginTop: 10 }}>업체에 정보 제공을 동의한 신청만 보여요.</Muted>
      </Box>
    </ScrollView>
  );
}
