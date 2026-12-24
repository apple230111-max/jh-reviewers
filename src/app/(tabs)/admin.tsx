import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Btn, Empty, Field, Muted } from '../../components/ui';
import type { Application, Inquiry, Status } from '../../lib/data';
import { useStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../lib/theme';

export default function Admin() {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { isAdmin, campaigns, notices, refresh } = useStore();
  const [apps, setApps] = useState<Application[]>([]);
  const [inq, setInq] = useState<Inquiry[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [nt, setNt] = useState({ title: '', body: '', banner: false });

  const load = useCallback(async () => {
    if (!isAdmin) return;
    const [a, i] = await Promise.all([
      supabase.from('applications').select('*').order('created_at', { ascending: false }),
      supabase.from('inquiries').select('*').order('created_at', { ascending: false }),
    ]);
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
