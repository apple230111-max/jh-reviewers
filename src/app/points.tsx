import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Box, Btn, Empty, Field, Muted } from '../components/ui';
import { COMPANY } from '../lib/legal';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';

interface Entry { id: string; amount: number; kind: string; memo: string; created_at: string }
interface Req { id: string; type: '충전' | '출금'; amount: number; status: string; created_at: string }
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 적립금: 잔액, 충전·출금 신청, 내역. 돈은 계좌이체로 오가고 관리자가 확인 후 반영합니다. */
export default function Points() {
  const t = useTheme();
  const { session, isBusiness, isAdmin, profile, refresh, myApps } = useStore();
  // 리뷰어는 출금만, 업체(와 관리자)는 충전과 출금 둘 다
  const modes = (isBusiness || isAdmin ? ['충전', '출금'] : ['출금']) as ('충전' | '출금')[];
  const [list, setList] = useState<Entry[]>([]);
  const [reqs, setReqs] = useState<Req[]>([]);
  const [mode, setMode] = useState<'충전' | '출금' | null>(null);
  const [f, setF] = useState({ amount: '', depositor: '', bank: '', account: '', holder: '' });
  const [busy, setBusy] = useState(false);
  const [held, setHeld] = useState(0);
  const [remember, setRemember] = useState(true);
  const saved = !!(profile?.bank && profile?.account_no);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  const load = useCallback(async () => {
    if (!session) return;
    const [l, r] = await Promise.all([
      supabase.from('points_ledger').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('point_requests').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(20),
    ]);
    setList((l.data as Entry[]) ?? []);
    setReqs((r.data as Req[]) ?? []);
    const h = await supabase.rpc('my_reserved');
    setHeld(typeof h.data === 'number' ? h.data : 0);
  }, [session]);
  useEffect(() => { load(); }, [load]);
  // 출금을 열 때 저장해 둔 계좌를 자동으로 채움
  const open = (m: '충전' | '출금') => {
    if (mode === m) return setMode(null);
    setMode(m);
    if (m === '출금' && profile) setF((o) => ({ ...o, bank: o.bank || profile.bank || '', account: o.account || profile.account_no || '', holder: o.holder || profile.holder || '' }));
  };
  const forget = async () => {
    await supabase.from('profiles').update({ bank: '', account_no: '', holder: '' }).eq('id', session!.user.id);
    setF((o) => ({ ...o, bank: '', account: '', holder: '' }));
    await refresh();
    Alert.alert('저장한 계좌를 지웠어요');
  };

  const balance = list.reduce((s, e) => s + e.amount, 0);
  const pendingOut = reqs.filter((r) => r.type === '출금' && r.status === '대기').reduce((s, r) => s + r.amount, 0);
  // 리뷰 등록 전인 공고의 적립금은 출금할 수 없음
  const locked = myApps.filter((a) => a.status === '선정' && a.rewarded_at && !a.review_url).reduce((s, a) => s + (a.reward_amount ?? 0), 0);
  const canOut = Math.max(balance - pendingOut - locked - held, 0);

  const send = async () => {
    const amount = Number(f.amount.replace(/[^0-9]/g, ''));
    if (!amount || amount < 1000) return Alert.alert('1,000원 이상 입력해 주세요.');
    if (mode === '출금' && amount < 10000) return Alert.alert('출금은 1만 원 이상부터 신청할 수 있어요.');
    if (mode === '충전' && !f.depositor.trim()) return Alert.alert('입금자명을 입력해 주세요.');
    if (mode === '출금' && (!f.bank.trim() || !f.account.trim() || !f.holder.trim())) return Alert.alert('은행, 계좌번호, 예금주를 입력해 주세요.');
    if (mode === '출금' && amount > canOut) return Alert.alert('출금할 수 있는 적립금보다 많아요.', held ? `모집 중인 공고에 묶인 적립금 ${won(held)}은 출금할 수 없어요. 지금 출금할 수 있는 금액은 ${won(canOut)}이에요.` : locked ? `리뷰를 등록하기 전인 적립금 ${won(locked)}은 출금할 수 없어요. 지금 출금할 수 있는 금액은 ${won(canOut)}이에요.` : undefined);
    setBusy(true);
    const { error } = await supabase.from('point_requests').insert({
      user_id: session!.user.id, type: mode, amount,
      depositor: f.depositor.trim(), bank: f.bank.trim(), account: f.account.trim(), holder: f.holder.trim(),
    });
    setBusy(false);
    if (error) return Alert.alert('신청하지 못했어요', error.message);
    if (mode === '출금') {
      const acct = remember ? { bank: f.bank.trim(), account_no: f.account.trim(), holder: f.holder.trim() } : { bank: '', account_no: '', holder: '' };
      if (acct.bank !== (profile?.bank ?? '') || acct.account_no !== (profile?.account_no ?? '') || acct.holder !== (profile?.holder ?? '')) {
        await supabase.from('profiles').update(acct).eq('id', session!.user.id);
        await refresh();
      }
    }
    Alert.alert(mode === '충전' ? '충전 신청을 받았어요' : '출금 신청을 받았어요', mode === '충전' ? COMPANY.bankAccount ? `${COMPANY.bankAccount}로 입금해 주시면 확인 후 적립금이 들어가요.` : '담당자가 입금 계좌를 안내해 드려요. 입금이 확인되면 적립금이 들어가요.' : '확인 후 입력하신 계좌로 보내 드려요.');
    setMode(null); setF({ amount: '', depositor: '', bank: '', account: '', holder: '' }); load();
  };

  if (!session) return <View style={{ flex: 1, backgroundColor: t.bg, padding: 16 }}><Empty text="로그인하면 적립금을 볼 수 있어요." /></View>;
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ margin: 16, padding: 20, borderRadius: 16, backgroundColor: t.dark }}>
        <Text style={{ color: t.darkInk, opacity: 0.8 }}>내 적립금</Text>
        <Text style={{ color: t.darkInk, fontSize: 32, fontWeight: '900', marginTop: 4 }}>{won(balance)}</Text>
        {pendingOut ? <Text style={{ color: t.darkInk, opacity: 0.8, marginTop: 4 }}>출금 처리 중 {won(pendingOut)}</Text> : null}
        {locked ? <Text style={{ color: t.darkInk, opacity: 0.8, marginTop: 4 }}>리뷰 등록 전 {won(locked)} · 리뷰를 올리면 출금할 수 있어요</Text> : null}
        {held ? <Text style={{ color: t.darkInk, opacity: 0.8, marginTop: 4 }}>모집 중인 공고에 묶임 {won(held)}</Text> : null}
        {locked || pendingOut || held ? <Text style={{ color: t.darkInk, fontWeight: '800', marginTop: 4 }}>지금 출금 가능 {won(canOut)}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          {modes.map((m) => (
            <Pressable key={m} onPress={() => open(m)} style={{ flex: 1, minHeight: 44, borderRadius: 10, backgroundColor: mode === m ? t.darkInk : 'transparent', borderWidth: 1.5, borderColor: t.darkInk, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button">
              <Text style={{ color: mode === m ? t.dark : t.darkInk, fontWeight: '800', fontSize: 16 }}>{m}하기</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {mode ? (
        <Box title={`${mode} 신청`}>
          <Muted>{mode === '충전' ? '업체 회원이 모집 비용으로 쓸 적립금을 충전해요. 신청 후 회사 계좌로 입금하시면 확인 후 넣어 드려요.' : (isBusiness ? '남은 적립금을 내 계좌로 돌려받아요. 관리자가 확인한 뒤 보내 드려요.' : '리뷰 활동으로 받은 적립금을 내 계좌로 받아요. 관리자가 확인한 뒤 보내 드려요.')}</Muted>
          {mode === '충전' ? <Text style={{ color: t.ink, fontWeight: '700', marginTop: 8 }}>{COMPANY.bankAccount ? `입금 계좌: ${COMPANY.bankAccount}` : '입금 계좌는 신청 후 담당자가 안내해 드려요.'}</Text> : null}
          <Field label="금액(원)" value={f.amount} onChangeText={set('amount')} keyboardType="number-pad" placeholder={mode === '출금' ? '1만 원 이상, 수수료 없음' : '예: 50000'} />
          {mode === '충전' ? <Field label="입금자명" value={f.depositor} onChangeText={set('depositor')} /> : (
            <>
              <Field label="은행" value={f.bank} onChangeText={set('bank')} />
              <Field label="계좌번호" value={f.account} onChangeText={set('account')} keyboardType="number-pad" />
              <Field label="예금주" value={f.holder} onChangeText={set('holder')} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
                <Switch value={remember} onValueChange={setRemember} trackColor={{ true: t.yel }} accessibilityLabel="다음에도 이 계좌 쓰기" />
                <Text style={{ flex: 1, color: t.ink }}>다음에도 이 계좌 쓰기</Text>
                {saved ? <Pressable onPress={forget} hitSlop={8} accessibilityRole="button"><Text style={{ color: t.red, fontWeight: '700' }}>저장한 계좌 지우기</Text></Pressable> : null}
              </View>
            </>
          )}
          <Btn dark title={`${mode} 신청하기`} busy={busy} onPress={send} />
        </Box>
      ) : null}

      {reqs.some((r) => r.status === '대기') ? (
        <Box title="처리 중인 신청">
          {reqs.filter((r) => r.status === '대기').map((r) => <Muted key={r.id}>{r.created_at.slice(0, 10)} · {r.type} {won(r.amount)} · 확인 중</Muted>)}
        </Box>
      ) : null}

      <Box title="적립금 내역">
        {list.length ? list.map((e) => (
          <View key={e.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.ink, fontWeight: '700' }}>{e.kind}</Text>
              <Muted>{e.created_at.slice(0, 10)}{e.memo ? ` · ${e.memo}` : ''}</Muted>
            </View>
            <Text style={{ color: e.amount > 0 ? t.gold : t.red, fontWeight: '800' }}>{e.amount > 0 ? '+' : ''}{won(e.amount)}</Text>
          </View>
        )) : <Muted>아직 내역이 없어요.</Muted>}
      </Box>
    </ScrollView>
  );
}
