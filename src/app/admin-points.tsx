import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Box, Btn, Chip, Field, Muted } from '../components/ui';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';

interface Req { id: string; user_id: string; type: '충전' | '출금'; amount: number; depositor: string; bank: string; account: string; holder: string; status: string; created_at: string }
interface Member { id: string; name: string; phone: string }
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const KINDS = ['리뷰 보상', '무료 제공', '모집 사용', '조정'] as const;

/** 관리자: 충전·출금 신청 처리와 적립금 지급·차감 */
export default function AdminPoints() {
  const t = useTheme();
  const { isAdmin } = useStore();
  const [reqs, setReqs] = useState<Req[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [who, setWho] = useState<string>('');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number]>('리뷰 보상');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [r, m] = await Promise.all([
      supabase.from('point_requests').select('*').eq('status', '대기').order('created_at'),
      supabase.from('profiles').select('id,name,phone').order('name'),
    ]);
    setReqs((r.data as Req[]) ?? []);
    setMembers((m.data as Member[]) ?? []);
  }, []);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name || '회원';

  const decide = (r: Req, ok: boolean) => Alert.alert(
    ok ? `${r.type} 완료 처리` : '신청 거절',
    ok ? (r.type === '충전' ? `${r.depositor} 이름으로 ${won(r.amount)} 입금된 것을 확인하셨나요?` : `${r.bank} ${r.account} (${r.holder})로 ${won(r.amount)}을 보내셨나요?`) : '이 신청을 거절할까요?',
    [{ text: '아니요', style: 'cancel' }, { text: ok ? '네, 완료' : '거절', style: ok ? 'default' : 'destructive', onPress: async () => {
      const { error } = await supabase.from('point_requests').update({ status: ok ? '완료' : '거절' }).eq('id', r.id);
      if (error) Alert.alert('처리하지 못했어요', error.message); else load();
    } }],
  );

  const give = async () => {
    const n = Number(amount.replace(/[^0-9]/g, ''));
    if (!who || !n) return Alert.alert('회원과 금액을 골라 주세요.');
    const value = kind === '모집 사용' ? -n : n;
    setBusy(true);
    const { error } = await supabase.from('points_ledger').insert({ user_id: who, amount: value, kind, memo: memo.trim() });
    setBusy(false);
    if (error) return Alert.alert('기록하지 못했어요', error.message);
    Alert.alert('기록했어요', `${nameOf(who)}님 ${kind} ${won(value)}`);
    setAmount(''); setMemo('');
  };

  if (!isAdmin) return <View style={{ flex: 1, backgroundColor: t.bg, padding: 16 }}><Muted>관리자만 볼 수 있어요.</Muted></View>;
  const found = q.trim() ? members.filter((m) => (m.name + m.phone).includes(q.trim())).slice(0, 8) : [];
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Box title={`처리할 신청 ${reqs.length ? `· ${reqs.length}건` : ''}`}>
        {reqs.length ? reqs.map((r) => (
          <View key={r.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <Text style={{ color: t.ink, fontWeight: '800' }}>{r.type} {won(r.amount)} · {nameOf(r.user_id)}</Text>
            <Muted>{r.created_at.slice(0, 10)} · {r.type === '충전' ? `입금자 ${r.depositor}` : `${r.bank} ${r.account} (${r.holder})`}</Muted>
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
              <Pressable onPress={() => decide(r, true)} hitSlop={8}><Text style={{ color: t.gold, fontWeight: '800' }}>완료 처리</Text></Pressable>
              <Pressable onPress={() => decide(r, false)} hitSlop={8}><Text style={{ color: t.red, fontWeight: '700' }}>거절</Text></Pressable>
            </View>
          </View>
        )) : <Muted>처리할 신청이 없어요.</Muted>}
      </Box>
      <Box title="적립금 지급·차감">
        <Muted>리뷰어 보상 지급, 업체 무료 제공, 모집 비용 차감에 써요.</Muted>
        <Field label="회원 찾기 (이름 또는 연락처)" value={q} onChangeText={setQ} />
        {found.map((m) => <Chip key={m.id} label={`${m.name || '이름 없음'} ${m.phone}`} on={who === m.id} onPress={() => setWho(m.id)} />)}
        {who ? <Muted style={{ marginTop: 6 }}>선택: {nameOf(who)}</Muted> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
          {KINDS.map((k) => <Chip key={k} label={k} on={kind === k} onPress={() => setKind(k)} />)}
        </View>
        <Field label={kind === '모집 사용' ? '차감할 금액(원)' : '금액(원)'} value={amount} onChangeText={setAmount} keyboardType="number-pad" />
        <Field label="메모 (회원에게 보여요)" value={memo} onChangeText={setMemo} placeholder="예: OO카페 체험단 리뷰 보상" />
        <Btn dark title="기록하기" busy={busy} onPress={give} />
      </Box>
    </ScrollView>
  );
}
