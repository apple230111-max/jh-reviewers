import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Box, Chip, Field, Muted } from '../components/ui';
import type { Profile } from '../lib/data';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';

const FILTERS = ['전체', '리뷰어', '업체', '승인 대기'] as const;
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 관리자: 회원·업체 목록, 업체 승인과 승인 취소 */
export default function AdminMembers() {
  const t = useTheme();
  const { isAdmin, session } = useStore();
  const [list, setList] = useState<Profile[]>([]);
  const [bal, setBal] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('전체');
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const [p, l] = await Promise.all([
      supabase.from('profiles').select('*').order('name'),
      supabase.from('points_ledger').select('user_id,amount'),
    ]);
    setList((p.data as Profile[]) ?? []);
    const m: Record<string, number> = {};
    ((l.data as { user_id: string; amount: number }[]) ?? []).forEach((r) => { m[r.user_id] = (m[r.user_id] ?? 0) + r.amount; });
    setBal(m);
  }, []);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  const setBiz = (p: Profile, biz_status: '' | '승인' | '거절', label: string) =>
    Alert.alert(label, `${p.biz_name || p.name}님을 ${label}할까요?${biz_status === '' ? ' 리뷰어 회원으로 바뀌고, 더 이상 공고를 올릴 수 없어요.' : ''}`, [
      { text: '아니요', style: 'cancel' },
      { text: label, style: biz_status === '승인' ? 'default' : 'destructive', onPress: async () => {
        const { error } = await supabase.from('profiles').update({ biz_status }).eq('id', p.id);
        if (error) Alert.alert('저장하지 못했어요', error.message); else load();
      } },
    ]);

  if (!isAdmin) return <View style={{ flex: 1, backgroundColor: t.bg, padding: 16 }}><Muted>관리자만 볼 수 있어요.</Muted></View>;
  const qq = q.trim();
  const shown = list.filter((p) =>
    (filter === '전체' || (filter === '업체' && p.biz_status === '승인') || (filter === '승인 대기' && p.biz_status === '신청') || (filter === '리뷰어' && p.biz_status !== '승인' && !p.is_admin))
    && (!qq || [p.name, p.phone, p.biz_name, p.biz_no].join(' ').includes(qq)));
  const kind = (p: Profile) => (p.is_admin ? '관리자' : p.biz_status === '승인' ? '업체' : p.biz_status === '신청' ? '업체 승인 대기' : '리뷰어');

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Box>
        <Field label="이름, 연락처, 업체명으로 찾기" value={q} onChangeText={setQ} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
          {FILTERS.map((f) => <Chip key={f} label={f} on={filter === f} onPress={() => setFilter(f)} />)}
        </View>
        <Muted style={{ marginTop: 6 }}>{shown.length}명</Muted>
      </Box>
      <Box>
        {shown.length ? shown.map((p) => (
          <View key={p.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ color: t.ink, fontWeight: '800', flex: 1 }} numberOfLines={1}>{p.biz_name ? `${p.biz_name} · ` : ''}{p.name || '이름 없음'}</Text>
              <Text style={{ color: p.biz_status === '승인' ? t.gold : t.mute, fontWeight: '700', fontSize: 13 }}>{kind(p)}</Text>
            </View>
            <Muted>{p.phone || '연락처 없음'}{p.biz_no ? ` · 사업자 ${p.biz_no}` : ''} · 적립금 {won(bal[p.id] ?? 0)}{p.free_review ? ` · 무료 1건 ${p.free_review}` : ''}</Muted>
            {p.id !== session?.user.id && !p.is_admin ? (
              <View style={{ flexDirection: 'row', gap: 18, marginTop: 6 }}>
                {p.biz_status === '신청' ? <>
                  <Pressable onPress={() => setBiz(p, '승인', '승인')} hitSlop={8}><Text style={{ color: t.gold, fontWeight: '800' }}>업체 승인</Text></Pressable>
                  <Pressable onPress={() => setBiz(p, '거절', '거절')} hitSlop={8}><Text style={{ color: t.red, fontWeight: '700' }}>거절</Text></Pressable>
                </> : null}
                {p.biz_status === '승인' ? <Pressable onPress={() => setBiz(p, '', '업체 승인 취소')} hitSlop={8}><Text style={{ color: t.red, fontWeight: '700' }}>업체 승인 취소</Text></Pressable> : null}
              </View>
            ) : null}
          </View>
        )) : <Muted>해당하는 회원이 없어요.</Muted>}
      </Box>
    </ScrollView>
  );
}
