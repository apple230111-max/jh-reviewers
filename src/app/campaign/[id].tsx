import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Thumb } from '../../components/CampaignCard';
import { confirmCancel } from '../../lib/apply';
import { Box, Btn, Empty, Field, Muted } from '../../components/ui';
import { dday, ddText, md, won } from '../../lib/data';
import { useStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../lib/theme';

export default function CampaignDetail() {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { campaigns, counts, myApps, profile, session, likes, toggleLike, refresh } = useStore();
  const c = campaigns.find((x) => x.id === id);
  const mine = myApps.find((a) => a.campaign_id === id);
  const [f, setF] = useState({ name: '', phone: '', blog: '', insta: '', visitors: '', message: '' });
  const [agree, setAgree] = useState(false);
  const [agree3, setAgree3] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) setF((o) => ({ ...o, name: o.name || profile.name, phone: o.phone || profile.phone, blog: o.blog || profile.blog, insta: o.insta || profile.insta }));
  }, [profile]);

  if (!c) return <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: 100 }}><Empty text="공고를 찾을 수 없어요." /></View>;

  const n = dday(c.deadline);
  const k = counts[c.id] ?? 0;
  const closed = n != null && n < 0;
  const steps: [string, string | null][] = [['신청 마감', c.deadline], ['선정 발표', c.announce], [c.kind === '기자단' ? '활동 기간' : '체험 기간', c.use_until], ['리뷰 마감', c.review_due]];
  let nowSet = false;
  const set = (key: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [key]: v }));

  // 빠진 항목은 화면 가운데 알림 창으로도 보여 줍니다.
  const fail = (m: string) => { setErr(m); Alert.alert('신청서를 확인해 주세요', m); };
  const submit = async () => {
    setErr('');
    if (!session) return router.push('/login');
    if (!f.name.trim() || !f.phone.trim()) return fail('이름과 연락처를 입력해 주세요.');
    if (!f.blog.trim() && !f.insta.trim()) return fail('블로그 주소나 인스타그램 주소를 적어 주세요.');
    if (!/^[0-9\-\s+]{9,}$/.test(f.phone.trim())) return fail('연락처를 숫자로 입력해 주세요.');
    if (!agree) return fail('개인정보 수집·이용에 동의해 주세요.');
    if (!agree3) return fail('업체(광고주)에게 신청 정보를 제공하는 데 동의해 주세요. 업체가 신청서를 보고 선정해요.');
    setBusy(true);
    const { error } = await supabase.from('applications').insert({
      campaign_id: c.id, user_id: session.user.id, name: f.name.trim(), phone: f.phone.trim(), blog: f.blog.trim(), insta: f.insta.trim(),
      addr: c.kind === '배송형' ? profile?.addr ?? '' : '', visitors: f.visitors ? Number(f.visitors) : null, message: f.message.trim(), biz_consent: true,
    });
    if (!error && profile && !profile.phone) {
      await supabase.from('profiles').update({ name: f.name.trim(), phone: f.phone.trim(), blog: f.blog.trim(), insta: f.insta.trim() }).eq('id', session.user.id);
    }
    setBusy(false);
    if (error) return fail(error.code === '23505' ? '이미 신청한 공고예요.' : '신청을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    await refresh();
    Alert.alert('신청이 접수되었어요', '선정 결과는 내 활동 탭과 알림에서 확인할 수 있어요.');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <View style={{ aspectRatio: 16 / 11 }}><Thumb c={c} radius={0} /></View>
        <View style={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Text style={[st.tag, { backgroundColor: t.soft, color: t.ink }]}>{c.kind}</Text>
            {c.channels.map((x) => <Text key={x} style={[st.tag, { backgroundColor: t.dark, color: t.darkInk }]}>{x}</Text>)}
            <Text style={[st.tag, { backgroundColor: t.red, color: '#fff' }]}>{ddText(n)}</Text>
          </View>
          <Text style={[st.title, { color: t.ink }]}>{c.title}</Text>
          <Muted>{[c.brand, [c.area, c.region].filter(Boolean).join(' '), c.category].filter(Boolean).join(' · ')}</Muted>
          {c.value ? <Text style={{ color: t.gold, fontWeight: '800', fontSize: 17, marginTop: 6 }}>{won(c.value)}</Text> : null}
          {c.reward_points ? <Text style={{ color: t.ink, fontWeight: '700', fontSize: 15, marginTop: 4 }}>선정되면 적립금 {won(c.reward_points)}</Text> : null}
        </View>
        <Box>
          <View style={{ flexDirection: 'row' }}>
            {[['모집', `${c.slots}명`], ['신청', `${k}명`], ['경쟁률', `${(k / c.slots).toFixed(1)} : 1`]].map(([a, b]) => (
              <View key={a} style={{ flex: 1, alignItems: 'center' }}><Muted>{a}</Muted><Text style={{ color: t.ink, fontSize: 19, fontWeight: '800' }}>{b}</Text></View>
            ))}
          </View>
        </Box>
        <Box title="일정">
          {steps.filter((x) => x[1]).map(([a, d]) => {
            const past = (dday(d) ?? 0) < 0;
            const now = !past && !nowSet;
            if (now) nowSet = true;
            return (
              <View key={a} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, gap: 10 }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: past ? t.gold : now ? t.yel : t.line }} />
                <Text style={{ flex: 1, color: past ? t.mute : t.ink, fontSize: 15, fontWeight: now ? '700' : '400' }}>{a}</Text>
                <Muted>{md(d)}</Muted>
              </View>
            );
          })}
        </Box>
        <Box title="제공 내역"><Text style={{ color: t.ink, fontSize: 15, lineHeight: 22 }}>{c.reward}</Text></Box>
        <Box title="미션">
          <Text style={{ color: t.ink, fontSize: 15, lineHeight: 22 }}>{c.mission}</Text>
          {c.keywords.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>{c.keywords.map((w) => <Text key={w} style={[st.kw, { backgroundColor: t.soft, color: t.ink }]}>#{w}</Text>)}</View> : null}
        </Box>

        {mine ? (
          <Box title="내 신청"><Text style={{ color: t.ink, fontSize: 15 }}>상태: <Text style={{ fontWeight: '800', color: t.gold }}>{mine.status === '접수' ? '업체 검토중' : mine.status}</Text>{mine.review_url ? ' · 리뷰 등록 완료' : ''}</Text>
            <Muted style={{ marginTop: 6 }}>{mine.status === '접수' ? '선정 발표 전까지는 아래 "신청 취소"로 취소할 수 있어요.' : '선정 결과가 나온 뒤에는 신청을 취소할 수 없어요.'}</Muted>
          </Box>
        ) : !closed && session ? (
          <Box title="신청서">
            <Muted>블로그 주소와 인스타그램 주소 중 하나 이상 적어 주세요.</Muted>
            <Field label="이름" value={f.name} onChangeText={set('name')} autoComplete="name" />
            <Field label="연락처" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="예: 010-1234-5678" autoComplete="tel" />
            <Field label="블로그 주소" value={f.blog} onChangeText={set('blog')} keyboardType="url" autoCapitalize="none" placeholder="예: https://blog.naver.com/아이디" />
            <Field label="인스타그램 주소" value={f.insta} onChangeText={set('insta')} keyboardType="url" autoCapitalize="none" placeholder="예: https://instagram.com/아이디" />
            <Field label="블로그 하루 방문자 수 또는 인스타그램 팔로워 수" value={f.visitors} onChangeText={set('visitors')} keyboardType="number-pad" placeholder="예: 300" />
            <Field label="지원 동기 / 하고 싶은 말" value={f.message} onChangeText={set('message')} multiline placeholder="예: 이 지역에 살아서 자주 방문해요. 사진을 꼼꼼히 찍어 올릴게요." />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
              <Switch value={agree} onValueChange={setAgree} trackColor={{ true: t.yel }} />
              <Text style={{ flex: 1, color: t.mute, fontSize: 14 }}>(필수) 개인정보(이름, 연락처, 블로그·인스타그램 주소, 방문자·팔로워 수, 지원 동기)를 신청 접수와 선정 안내를 위해 수집·이용하는 데 동의합니다.</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
              <Switch value={agree3} onValueChange={setAgree3} trackColor={{ true: t.yel }} />
              <Text style={{ flex: 1, color: t.mute, fontSize: 14 }}>(필수) 선정과 체험 진행을 위해 이 공고를 올린 업체(광고주)에게 신청서 내용과 리뷰 주소, 선정 시 배송 주소를 제공하는 데 동의합니다. 보유 기간: 체험과 리뷰가 끝날 때까지.</Text>
            </View>
            {err ? <Text style={{ color: t.red, marginTop: 8 }}>{err}</Text> : null}
          </Box>
        ) : null}
      </ScrollView>

      <View style={[st.cta, { backgroundColor: t.bg, borderColor: t.line, paddingBottom: ins.bottom + 10 }]}>
        <Pressable
          onPress={() => (session ? toggleLike(c.id).catch((e) => Alert.alert('찜하지 못했어요', e?.message ?? '')) : router.push('/login'))}
          style={[st.like, { borderColor: t.line, backgroundColor: t.card }]}
          accessibilityLabel="찜하기"
        >
          <Ionicons name={likes.has(c.id) ? 'heart' : 'heart-outline'} size={26} color={likes.has(c.id) ? '#e5484d' : t.ink} />
        </Pressable>
        {mine?.status === '접수' ? (
          <>
            <View style={[st.state, { backgroundColor: t.soft, borderColor: t.line }]} accessibilityLabel="업체 검토중">
              <Text style={{ color: t.gold, fontWeight: '800', fontSize: 16 }}>업체 검토중</Text>
            </View>
            <Pressable onPress={() => confirmCancel(mine.id, c.title, refresh)} style={[st.state, { backgroundColor: t.card, borderColor: t.red }]} accessibilityRole="button">
              <Text style={{ color: t.red, fontWeight: '800', fontSize: 16 }}>신청 취소</Text>
            </Pressable>
          </>
        ) : (
          <Btn
            style={{ flex: 1, marginTop: 0 }}
            busy={busy}
            disabled={closed || !!mine}
            title={mine ? (mine.status === '선정' ? '선정되었어요' : '선정되지 않았어요') : closed ? '마감된 공고예요' : session ? '신청하기' : '로그인하고 신청하기'}
            onPress={submit}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  state: { flex: 1, minHeight: 52, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  tag: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  title: { fontSize: 23, fontWeight: '800', lineHeight: 30, marginTop: 10, marginBottom: 4 },
  kw: { fontSize: 13, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  cta: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1 },
  like: { width: 52, height: 52, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
