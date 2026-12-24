import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Thumb } from '../../components/CampaignCard';
import { Box, Btn, Empty, Field, Muted } from '../../components/ui';
import { confirmCancel } from '../../lib/apply';
import { deleteAccount, signOut } from '../../lib/auth';
import { dday, grade, md } from '../../lib/data';
import { useStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../lib/theme';

export default function My() {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { session, profile, myApps, campaigns, likes, saveProfile, refresh, isAdmin, isBusiness, ownCampaigns, counts } = useStore();
  const [f, setF] = useState({ name: '', phone: '', blog: '', insta: '', addr: '' });
  const [rv, setRv] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (profile) setF({ name: profile.name, phone: profile.phone, blog: profile.blog, insta: profile.insta, addr: profile.addr }); }, [profile]);

  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: ins.top + 60, paddingHorizontal: 16 }}>
        <Empty text={'로그인하면 신청 내역과 선정 결과,\n리뷰어 등급을 볼 수 있어요.'} />
        <Btn title="로그인" onPress={() => router.push('/login')} />
      </View>
    );
  }

  const done = myApps.filter((a) => a.review_url).length;
  const g = grade(done);
  const pct = g.next ? Math.round(((done - g.min) / (g.next[1] - g.min)) * 100) : 100;
  const sum: [string, number, (() => void) | undefined][] = [
    ['신청', myApps.length, undefined],
    ['선정', myApps.filter((a) => a.status === '선정').length, undefined],
    ['리뷰 대기', myApps.filter((a) => a.status === '선정' && !a.review_url).length, undefined],
    ['찜', likes.size, () => router.push('/likes')],
  ];
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  const submitReview = async (appId: string) => {
    const u = (rv[appId] ?? '').trim();
    if (!/^https:\/\/\S+$/.test(u)) return Alert.alert('글 주소를 확인해 주세요', 'https:// 로 시작하는 주소를 넣어 주세요.');
    const { error } = await supabase.from('applications').update({ review_url: u }).eq('id', appId);
    if (error) return Alert.alert('등록하지 못했어요', error.message);
    await refresh();
    Alert.alert('리뷰를 등록했어요', '수고하셨어요!');
  };

  const takeDown = (id: string, title: string, n: number) => {
    if (n > 0) return Alert.alert('내릴 수 없어요', '이미 신청자가 있는 공고는 직접 내릴 수 없어요. 관리자에게 문의해 주세요.');
    Alert.alert('공고 내리기', `"${title}" 공고를 내릴까요? 내리면 되돌릴 수 없어요.`, [
      { text: '아니요', style: 'cancel' },
      { text: '내리기', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.from('campaigns').delete().eq('id', id).select('id');
        if (error || !data?.length) return Alert.alert('내리지 못했어요', '신청자가 있으면 관리자에게 문의해 주세요.');
        await refresh();
      } },
    ]);
  };
  const confirmDelete = async () => {
    // 남은 적립금이 있으면 먼저 알려 줍니다 (탈퇴하면 소멸)
    const { data } = await supabase.from('points_ledger').select('amount').eq('user_id', session.user.id);
    const bal = ((data as { amount: number }[]) ?? []).reduce((a, r) => a + r.amount, 0);
    const warn = bal > 0 ? `남은 적립금 ${bal.toLocaleString('ko-KR')}원이 사라져요. 먼저 출금하시길 권해요.\n\n` : '';
    Alert.alert('회원 탈퇴', `${warn}탈퇴하면 신청 내역과 내 정보가 모두 지워지고 되돌릴 수 없어요. 탈퇴할까요?`, [
      ...(bal > 0 ? [{ text: '적립금 보기', onPress: () => router.push('/points') }] : []),
      { text: '취소', style: 'cancel' },
      { text: '탈퇴', style: 'destructive', onPress: async () => { try { await deleteAccount(); await refresh(); } catch (e: any) { Alert.alert('탈퇴하지 못했어요', e?.message ?? ''); } } },
    ]);
  };

  const nm = profile?.name || '리뷰어';
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Box style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: t.dark, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.darkInk, fontSize: 20, fontWeight: '800' }}>{nm.slice(0, 1)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.ink, fontSize: 18, fontWeight: '800' }}>
            {nm}{isBusiness ? null : <Text style={{ backgroundColor: g.color, color: '#1a1408', fontSize: 12 }}>  {g.name} </Text>}
          </Text>
          <Muted>{isAdmin ? '관리자 계정' : isBusiness ? '업체 계정' : '리뷰어 계정'}</Muted>
        </View>
      </Box>
      {!isBusiness ? (<>
      <Box title={`리뷰어 등급 · ${g.name}`}>
        <Muted>완료한 리뷰 {done}건{g.next ? ` · ${g.next[0]}까지 ${g.next[1] - done}건 남았어요` : ' · 최고 등급이에요'}</Muted>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: t.line, marginTop: 8, overflow: 'hidden' }}><View style={{ width: `${pct}%`, height: '100%', backgroundColor: t.yel }} /></View>
      </Box>
      <Box style={{ flexDirection: 'row', paddingVertical: 8 }}>
        {sum.map(([a, b, fn]) => (
          <Pressable key={a} onPress={fn} disabled={!fn} style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}>
            <Text style={{ color: t.ink, fontSize: 22, fontWeight: '800' }}>{b}</Text><Muted>{a}</Muted>
          </Pressable>
        ))}
      </Box>
      </>) : null}

      {isBusiness ? (
        <Box title={`업체 회원 · ${profile?.biz_name || '내 업체'}`}>
          <Btn dark title="모집 공고 올리기" onPress={() => router.push('/admin-campaign')} />
          {ownCampaigns.length ? ownCampaigns.map((c) => (
            <View key={c.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Pressable onPress={() => (c.review_status === '공개' ? router.push(`/campaign/${c.id}`) : null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.ink, fontWeight: '700' }} numberOfLines={1}>{c.title}</Text>
                  <Muted>마감 {md(c.deadline)} · 신청 {counts[c.id] ?? 0}명 / 모집 {c.slots}명</Muted>
                </View>
                <Text style={{ fontWeight: '800', fontSize: 13, color: c.review_status === '공개' ? t.gold : c.review_status === '반려' ? t.red : t.mute }}>{c.review_status === '검토중' ? '검토 중' : c.review_status === '반려' ? '반려됨' : '공개 중'}</Text>
              </Pressable>
              {c.review_status === '반려' && c.review_note ? <Text style={{ color: t.red, marginTop: 4, fontSize: 14 }}>반려 사유: {c.review_note}</Text> : null}
<Muted style={{ fontSize: 13 }}>{c.reward_points ? `리뷰어 1명 적립금 ${c.reward_points.toLocaleString('ko-KR')}원 · 모두 선정하면 ${(c.reward_points * c.slots).toLocaleString('ko-KR')}원` : '리뷰어 적립금 없음'}</Muted>
              <View style={{ flexDirection: 'row', gap: 18, marginTop: 6 }}>
                <Pressable onPress={() => router.push({ pathname: '/biz-applicants', params: { id: c.id } })} hitSlop={8} accessibilityRole="button"><Text style={{ color: t.ink, fontWeight: '800' }}>신청자 {counts[c.id] ?? 0}명 보기</Text></Pressable>
                <Pressable onPress={() => router.push({ pathname: '/admin-campaign', params: { id: c.id } })} hitSlop={8} accessibilityRole="button"><Text style={{ color: t.gold, fontWeight: '700' }}>고치기</Text></Pressable>
                <Pressable onPress={() => takeDown(c.id, c.title, counts[c.id] ?? 0)} hitSlop={8} accessibilityRole="button"><Text style={{ color: t.red, fontWeight: '700' }}>내리기</Text></Pressable>
              </View>
            </View>
          )) : <Muted style={{ marginTop: 8 }}>아직 올린 공고가 없어요.</Muted>}
          <Muted style={{ marginTop: 8 }}>신청자 보기에서 리뷰어를 직접 선정하고, 등록된 리뷰 주소도 볼 수 있어요.</Muted>
          <View style={{ marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: t.soft }}>
            {profile?.free_review === '완료' ? <Text style={{ color: t.ink }}>무료 리뷰 1건: 진행 완료</Text>
              : profile?.free_review === '신청' ? <Text style={{ color: t.ink }}>무료 리뷰 1건: 신청됨 · 담당자가 직접 진행해 드려요</Text>
              : <Pressable onPress={async () => { await supabase.from('profiles').update({ free_review: '신청' }).eq('id', session.user.id); await refresh(); Alert.alert('무료 리뷰 1건을 신청했어요', '담당자가 연락드릴게요.'); }} accessibilityRole="button">
                  <Text style={{ color: t.ink, fontWeight: '800' }}>첫 리뷰 1건 무료 신청하기 ›</Text>
                </Pressable>}
          </View>
        </Box>
      ) : profile?.biz_status === '신청' ? (
        <Box><Muted>업체 가입 신청을 확인하고 있어요. 승인되면 여기서 공고를 올릴 수 있어요.</Muted></Box>
      ) : null}
      <Box>
        <Pressable onPress={() => router.push('/points')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }} accessibilityRole="button">
          <Text style={{ color: t.ink, fontSize: 17, fontWeight: '700' }}>적립금</Text>
          <Text style={{ color: t.gold, fontWeight: '700' }}>충전 · 출금 · 내역  ›</Text>
        </Pressable>
      </Box>
      {isBusiness && !myApps.length ? null : <Text style={{ color: t.ink, fontSize: 19, fontWeight: '700', marginHorizontal: 16, marginTop: 20 }}>내 신청 내역</Text>}
      {isBusiness && !myApps.length ? null : myApps.length ? myApps.map((a) => {
        const c = campaigns.find((x) => x.id === a.campaign_id);
        return (
          <Box key={a.id}>
            <Pressable onPress={() => router.push(`/campaign/${a.campaign_id}`)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Thumb c={c ?? {}} size={56} radius={10} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontWeight: '700' }} numberOfLines={2}>{c?.title ?? '삭제된 공고'}</Text>
                <Muted>{a.created_at.slice(0, 10)} 신청{a.status === '선정' && c?.review_due ? ` · 리뷰 마감 ${md(c.review_due)}` : ''}</Muted>
              </View>
              <Text style={{ fontWeight: '700', fontSize: 13, color: a.status === '선정' ? t.gold : t.mute }}>{a.review_url ? '리뷰 완료' : a.status === '접수' ? '업체 검토중' : a.status}</Text>
            </Pressable>
            {a.status === '선정' && !a.review_url ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <TextInput value={rv[a.id] ?? ''} onChangeText={(v) => setRv((o) => ({ ...o, [a.id]: v }))} placeholder="작성한 리뷰 글 주소" placeholderTextColor={t.hint} autoCapitalize="none" keyboardType="url"
                  style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 10, minHeight: 44, color: t.ink, fontSize: 16 }} />
                <Pressable onPress={() => submitReview(a.id)} style={{ backgroundColor: t.gold, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' }}>
                  <Text style={{ color: t.onGold, fontWeight: '700' }}>리뷰 등록</Text>
                </Pressable>
              </View>
            ) : null}
            {a.status === '접수' ? (
              <Pressable onPress={() => confirmCancel(a.id, c?.title ?? '이 공고', refresh)} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: 8 }} accessibilityRole="button">
                <Text style={{ color: t.red, fontWeight: '700', fontSize: 14 }}>신청 취소</Text>
              </Pressable>
            ) : null}
            {a.review_url ? <Muted style={{ marginTop: 8 }}>등록한 리뷰: {a.review_url}</Muted> : null}
            {a.rewarded_at ? <Text style={{ color: t.gold, marginTop: 6, fontWeight: '700' }}>보상 적립금 {(a.reward_amount ?? 0).toLocaleString('ko-KR')}원을 받았어요</Text> : a.review_url ? <Muted style={{ marginTop: 6 }}>리뷰를 확인한 뒤 보상 적립금이 들어가요</Muted> : null}
            {a.status === '선정' && (dday(c?.review_due) ?? 1) < 0 && !a.review_url ? <Text style={{ color: t.red, marginTop: 6, fontSize: 13 }}>리뷰 마감일이 지났어요.</Text> : null}
          </Box>
        );
      }) : <Empty text={'아직 신청한 공고가 없어요.\n홈에서 마음에 드는 공고를 골라 보세요.'} />}

      <Box title={isBusiness ? '담당자 정보' : '신청자 정보'}>
        <Muted>한 번 저장해 두면 신청서에 자동으로 채워져요.</Muted>
        <Field label="이름" value={f.name} onChangeText={set('name')} />
        <Field label="연락처" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <Field label="블로그 주소" value={f.blog} onChangeText={set('blog')} autoCapitalize="none" keyboardType="url" />
        <Field label="인스타그램 주소" value={f.insta} onChangeText={set('insta')} autoCapitalize="none" keyboardType="url" />
        <Field label="배송 받을 주소" value={f.addr} onChangeText={set('addr')} placeholder="배송형 체험 선정 시 사용" />
        <Btn title="내 정보 저장" busy={busy} onPress={async () => { setBusy(true); try { await saveProfile(f); Alert.alert('저장했어요'); } catch (e: any) { Alert.alert('저장하지 못했어요', e?.message ?? ''); } setBusy(false); }} />
      </Box>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 24 }}>
        <Pressable onPress={async () => { await signOut(); await refresh(); }} hitSlop={10}><Text style={{ color: t.mute }}>로그아웃</Text></Pressable>
        <Pressable onPress={confirmDelete} hitSlop={10}><Text style={{ color: t.mute }}>회원 탈퇴</Text></Pressable>
      </View>
    </ScrollView>
  );
}
