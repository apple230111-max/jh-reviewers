import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Btn, Empty, Field, Muted } from '../../components/ui';
import type { Application, Campaign, Inquiry, Profile, Status } from '../../lib/data';
import { md } from '../../lib/data';
import { useStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../lib/theme';

export default function Admin() {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { isAdmin, campaigns, notices, refresh, pendingCampaigns } = useStore();
  const [bizReq, setBizReq] = useState<Profile[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [apps, setApps] = useState<Application[]>([]);
  const [inq, setInq] = useState<Inquiry[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [nt, setNt] = useState({ title: '', body: '', banner: false });

  const load = useCallback(async () => {
    if (!isAdmin) return;
    const [a, i, b] = await Promise.all([
      supabase.from('applications').select('*').order('created_at', { ascending: false }),
      supabase.from('inquiries').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').eq('biz_status', '신청'),
    ]);
    setBizReq((b.data as Profile[]) ?? []);
    setApps((a.data as Application[]) ?? []);
    setInq((i.data as Inquiry[]) ?? []);
  }, [isAdmin]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!isAdmin) return <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: ins.top + 80 }}><Empty text="관리자 계정만 볼 수 있어요." /></View>;

  const setStatus = async (a: Application, status: Status) => {
    const { error } = await supabase.from('applications').update({ status }).eq('id', a.id);
    if (error) return Alert.alert('저장하지 못했어요', error.message);
    setApps((L) => L.map((x) => (x.id === a.id ? { ...x, status } : x)));
  };
  const del = (table: 'campaigns' | 'notices', id: string, label: string) =>
    Alert.alert(`${label} 삭제`, '삭제하면 되돌릴 수 없어요. 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => { const { error } = await supabase.from(table).delete().eq('id', id); if (error) Alert.alert('삭제하지 못했어요', error.message); await refresh(); load(); } },
    ]);
  const setBiz = async (p: Profile, biz_status: '승인' | '거절') => {
    const { error } = await supabase.from('profiles').update({ biz_status }).eq('id', p.id);
    if (error) return Alert.alert('저장하지 못했어요', error.message);
    setBizReq((L) => L.filter((x) => x.id !== p.id));
  };
  const review = (c: Campaign, review_status: '공개' | '반려') => {
    const note = (notes[c.id] ?? '').trim();
    if (review_status === '반려' && !note) return Alert.alert('반려 사유를 적어 주세요', '업체에게 알림으로 전달돼요.');
    Alert.alert(review_status === '공개' ? '공고 공개' : '공고 반려', review_status === '공개' ? `"${c.title}" 공고를 홈에 공개할까요?` : `"${c.title}" 공고를 반려할까요? 업체가 내용을 고쳐 다시 올릴 수 있어요.`, [
      { text: '아니요', style: 'cancel' },
      { text: review_status === '공개' ? '공개' : '반려', style: review_status === '공개' ? 'default' : 'destructive', onPress: async () => {
        const { error } = await supabase.from('campaigns').update({ review_status, review_note: review_status === '반려' ? note : '' }).eq('id', c.id);
        if (error) Alert.alert('저장하지 못했어요', error.message); else refresh();
      } },
    ]);
  };
  const postNotice = async () => {
    if (!nt.title.trim()) return Alert.alert('제목을 입력해 주세요.');
    const { error } = await supabase.from('notices').insert({ title: nt.title.trim(), body: nt.body.trim(), banner: nt.banner });
    if (error) return Alert.alert('저장하지 못했어요', error.message);
    setNt({ title: '', body: '', banner: false });
    refresh();
  };
  const link = (u?: string | null) => (u && /^https:\/\//.test(u) ? <Text style={{ color: t.gold }} onPress={() => Linking.openURL(u)}>{u}</Text> : <Text style={{ color: t.ink }}>{u}</Text>);

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: ins.top + 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 26, fontWeight: '800', color: t.ink, marginHorizontal: 16 }}>관리자</Text>
      <View style={{ marginHorizontal: 16 }}><Btn dark title="새 모집 공고 올리기" onPress={() => router.push('/admin-campaign')} /></View>
      <View style={{ marginHorizontal: 16 }}><Btn title="회원·업체 목록" onPress={() => router.push('/admin-members')} /></View>

      {bizReq.length ? (
        <Box title={`업체 가입 승인 · ${bizReq.length}건`}>
          {bizReq.map((p) => (
            <View key={p.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Text style={{ color: t.ink, fontWeight: '700' }}>{p.biz_name || '업체명 없음'} · {p.name}</Text>
              <Muted>{p.phone || '연락처 없음'} · 입점 문의 내용은 아래 목록에서 볼 수 있어요</Muted>
              <View style={{ flexDirection: 'row', gap: 16, marginTop: 6 }}>
                <Pressable onPress={() => setBiz(p, '승인')} hitSlop={8}><Text style={{ color: t.gold, fontWeight: '800' }}>승인</Text></Pressable>
                <Pressable onPress={() => setBiz(p, '거절')} hitSlop={8}><Text style={{ color: t.red, fontWeight: '700' }}>거절</Text></Pressable>
              </View>
            </View>
          ))}
        </Box>
      ) : null}

      {pendingCampaigns.length ? (
        <Box title={`검토할 업체 공고 · ${pendingCampaigns.length}건`}>
          {pendingCampaigns.map((c) => (
            <View key={c.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Text style={{ color: t.ink, fontWeight: '700' }}>{c.title}</Text>
              <Muted>{[c.brand, c.kind, c.category, `모집 ${c.slots}명`, `마감 ${md(c.deadline)}`].filter(Boolean).join(' · ')}</Muted>
              {c.reward ? <Muted>제공: {c.reward}</Muted> : null}
              {c.mission ? <Muted>미션: {c.mission}</Muted> : null}
              <TextInput value={notes[c.id] ?? ''} onChangeText={(v) => setNotes((o) => ({ ...o, [c.id]: v }))} placeholder="반려할 때 사유 (업체에게 보여요)" placeholderTextColor={t.hint}
                style={{ marginTop: 6, borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 10, minHeight: 44, color: t.ink, fontSize: 16 }} />
              <View style={{ flexDirection: 'row', gap: 16, marginTop: 6 }}>
                <Pressable onPress={() => review(c, '공개')} hitSlop={8}><Text style={{ color: t.gold, fontWeight: '800' }}>공개</Text></Pressable>
                <Pressable onPress={() => review(c, '반려')} hitSlop={8}><Text style={{ color: t.red, fontWeight: '700' }}>반려</Text></Pressable>
              </View>
            </View>
          ))}
        </Box>
      ) : null}

      <Text style={{ color: t.ink, fontSize: 19, fontWeight: '700', marginHorizontal: 16, marginTop: 24 }}>공고별 신청자</Text>
      {campaigns.length ? campaigns.map((c) => {
        const as = apps.filter((a) => a.campaign_id === c.id);
        const sel = as.filter((a) => a.status === '선정').length;
        return (
          <Box key={c.id}>
            <Pressable onPress={() => setOpen(open === c.id ? null : c.id)}>
              <Text style={{ color: t.ink, fontWeight: '700', fontSize: 15 }}>{c.title}</Text>
              <Muted>신청 {as.length} · 선정 {sel}/{c.slots} · 마감 {c.deadline}</Muted>
            </Pressable>
            {open === c.id ? (
              <View>
                {as.length ? as.map((a) => (
                  <View key={a.id} style={{ borderTopWidth: 1, borderColor: t.line, paddingVertical: 10, marginTop: 8 }}>
                    <Text style={{ color: t.ink, fontWeight: '700' }}>{a.name} · <Text style={{ fontWeight: '400' }} onPress={() => Linking.openURL(`tel:${a.phone}`)}>{a.phone}</Text></Text>
                    {a.blog ? link(a.blog) : null}
                    {a.insta ? link(a.insta) : null}
                    <Muted>방문자·팔로워 {a.visitors ?? '-'}{a.addr ? ` · 주소 ${a.addr}` : ''}</Muted>
                    {a.message ? <Text style={{ color: t.mute, marginTop: 2 }}>{a.message}</Text> : null}
                    {a.review_url ? <Text style={{ color: t.ink, marginTop: 4 }}>리뷰: {link(a.review_url)}</Text> : null}
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                      {(['접수', '선정', '미선정'] as Status[]).map((s) => (
                        <Pressable key={s} onPress={() => setStatus(a, s)} style={{ borderWidth: 1, borderColor: a.status === s ? t.gold : t.line, backgroundColor: a.status === s ? t.gold : t.bg, borderRadius: 8, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' }}>
                          <Text style={{ color: a.status === s ? t.onGold : t.ink, fontWeight: '600' }}>{s}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )) : <Muted style={{ marginTop: 8 }}>아직 신청자가 없어요.</Muted>}
                <Pressable onPress={() => del('campaigns', c.id, '공고')} style={{ marginTop: 10 }}><Text style={{ color: t.red }}>공고 삭제</Text></Pressable>
              </View>
            ) : null}
          </Box>
        );
      }) : <Empty text="아직 올린 공고가 없어요." />}

      <Box title="적립금 관리">
        <Btn dark title="충전·출금 신청 처리, 적립금 지급" onPress={() => router.push('/admin-points')} />
      </Box>

      <Box title="공지사항 올리기">
        <Field label="제목" value={nt.title} onChangeText={(v) => setNt((o) => ({ ...o, title: v }))} />
        <Field label="내용" value={nt.body} onChangeText={(v) => setNt((o) => ({ ...o, body: v }))} multiline />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
          <Switch value={nt.banner} onValueChange={(v) => setNt((o) => ({ ...o, banner: v }))} trackColor={{ true: t.yel }} />
          <Text style={{ color: t.ink }}>홈 화면 배너에도 보여 주기</Text>
        </View>
        <Btn dark title="공지 올리기" onPress={postNotice} />
        {notices.map((n) => (
          <View key={n.id} style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: t.line, paddingVertical: 10, marginTop: 8 }}>
            <Text style={{ color: t.ink, flex: 1 }}>{n.title}{n.banner ? ' · 배너' : ''}</Text>
            <Pressable onPress={() => del('notices', n.id, '공지')} hitSlop={8}><Text style={{ color: t.red }}>삭제</Text></Pressable>
          </View>
        ))}
      </Box>

      <Box title={`광고주 입점 문의 ${inq.length ? `· ${inq.length}건` : ''}`}>
        {inq.length ? inq.map((b) => (
          <View key={b.id} style={{ borderTopWidth: 1, borderColor: t.line, paddingVertical: 10 }}>
            <Text style={{ color: t.ink, fontWeight: '700' }}>{b.company} · {b.person} · <Text style={{ fontWeight: '400' }} onPress={() => Linking.openURL(`tel:${b.phone}`)}>{b.phone}</Text></Text>
            <Muted>{b.category} · {b.kind} · {b.created_at.slice(0, 10)}</Muted>
            {b.message ? <Text style={{ color: t.ink, marginTop: 4 }}>{b.message}</Text> : null}
          </View>
        )) : <Muted>아직 문의가 없어요.</Muted>}
      </Box>
    </ScrollView>
  );
}
