import React, { useState } from 'react';
import { Alert, Linking, Pressable, Text, TextInput, View } from 'react-native';
import type { Application, Campaign, Status } from '../lib/data';
import { dday, grade } from '../lib/data';
import { useReviewCount } from '../lib/reviewCounts';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';
import { Muted } from './ui';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 신청자 한 명. 업체와 관리자가 함께 씁니다. canPay 이면 리뷰 보상 지급 버튼이 나옵니다(관리자). */
export function ApplicantCard({ a, c, canPay, onChange }: { a: Application; c?: Campaign; canPay?: boolean; onChange: (a: Application) => void }) {
  const t = useTheme();
  const [amt, setAmt] = useState(c?.reward_points ? String(c.reward_points) : '');
  const [busy, setBusy] = useState(false);
  const done = useReviewCount(a.user_id);
  const g = done === undefined ? null : grade(done);
  const link = (u: string) => (/^https:\/\//.test(u) ? <Text style={{ color: t.gold }} onPress={() => Linking.openURL(u)}>{u}</Text> : <Text style={{ color: t.ink }}>{u}</Text>);

  const setStatus = async (status: Status) => {
    if (status === a.status) return;
    const pts = c?.reward_points ?? 0;
    if (pts && c?.owner_id && (status === '선정' || a.status === '선정')) {
      const msg = status === '선정' ? `${a.name}님을 선정하면 업체 적립금 ${won(pts)}이 리뷰어에게 넘어가요.` : `선정을 취소하면 ${a.name}님에게 넘어간 적립금 ${won(a.reward_amount ?? pts)}이 업체로 돌아와요.`;
      return Alert.alert(status === '선정' ? '리뷰어 선정' : '선정 취소', msg, [{ text: '아니요', style: 'cancel' }, { text: status === '선정' ? '선정' : '취소하기', onPress: () => save(status) }]);
    }
    save(status);
  };
  const save = async (status: Status) => {
    const { data, error } = await supabase.from('applications').update({ status }).eq('id', a.id).select('id');
    if (error || !data?.length) return Alert.alert('저장하지 못했어요', error?.message ?? '권한이 없어요.');
    const { data: n } = await supabase.from('applications').select('*').eq('id', a.id).maybeSingle();
    onChange((n as Application) ?? { ...a, status });
  };
  const pay = () => {
    const n = Number(amt.replace(/[^0-9]/g, ''));
    if (!n) return Alert.alert('지급할 금액을 적어 주세요');
    Alert.alert('리뷰 보상 지급', `${a.name}님에게 적립금 ${won(n)}을 지급할까요? 지급하면 되돌릴 수 없어요.`, [
      { text: '아니요', style: 'cancel' },
      { text: '지급', onPress: async () => {
        setBusy(true);
        const { error } = await supabase.rpc('pay_review_reward', { app: a.id, amt: n });
        setBusy(false);
        if (error) return Alert.alert('지급하지 못했어요', error.message);
        onChange({ ...a, reward_amount: n, rewarded_at: new Date().toISOString() });
      } },
    ]);
  };

  return (
    <View style={{ borderTopWidth: 1, borderColor: t.line, paddingVertical: 10, marginTop: 8 }}>
      {g ? <Text style={{ alignSelf: 'flex-start', backgroundColor: g.color, color: '#1a1408', fontWeight: '800', fontSize: 12, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 5, overflow: 'hidden', marginBottom: 4 }}>{g.name} · 완료 리뷰 {done}건</Text> : null}
      <Text style={{ color: t.ink, fontWeight: '700' }}>{a.name} · <Text style={{ fontWeight: '400' }} onPress={() => Linking.openURL(`tel:${a.phone}`)}>{a.phone}</Text></Text>
      {a.blog ? link(a.blog) : null}
      {a.insta ? link(a.insta) : null}
      <Muted>방문자·팔로워 {a.visitors ?? '-'}{a.addr ? ` · 주소 ${a.addr}` : ''} · {a.created_at.slice(0, 10)} 신청</Muted>
      {a.message ? <Text style={{ color: t.mute, marginTop: 2 }}>{a.message}</Text> : null}
      {a.status === '선정' && !a.review_url && (dday(c?.review_due) ?? 0) < 0 ? <Text style={{ color: t.red, marginTop: 4, fontWeight: '700' }}>리뷰 마감이 지났어요.{a.rewarded_at && c?.owner_id ? ' 미선정으로 바꾸면 넘긴 적립금이 돌아와요.' : ''}</Text> : null}
      {a.review_url ? <Text style={{ color: t.ink, marginTop: 4, fontWeight: '700' }}>리뷰: {link(a.review_url)}</Text> : a.status === '선정' ? <Muted style={{ marginTop: 4 }}>리뷰 등록 전이에요</Muted> : null}
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
        {(['접수', '선정', '미선정'] as Status[]).map((s) => (
          <Pressable key={s} onPress={() => setStatus(s)} accessibilityRole="button" accessibilityState={{ selected: a.status === s }}
            style={{ borderWidth: 1, borderColor: a.status === s ? t.gold : t.line, backgroundColor: a.status === s ? t.gold : t.bg, borderRadius: 8, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' }}>
            <Text style={{ color: a.status === s ? t.onGold : t.ink, fontWeight: '600' }}>{s === '접수' ? '검토중' : s}</Text>
          </Pressable>
        ))}
      </View>
      {a.rewarded_at ? <Text style={{ color: t.gold, marginTop: 8, fontWeight: '700' }}>적립금 {won(a.reward_amount ?? 0)} 전달 완료</Text>
        : canPay && a.status === '선정' && a.review_url ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' }}>
            <TextInput value={amt} onChangeText={setAmt} keyboardType="number-pad" placeholder="보상 금액(원)" placeholderTextColor={t.hint} accessibilityLabel="보상 금액"
              style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 10, minHeight: 44, color: t.ink, fontSize: 16 }} />
            <Pressable onPress={pay} disabled={busy} accessibilityRole="button" style={{ backgroundColor: t.dark, borderRadius: 10, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ color: t.darkInk, fontWeight: '800' }}>보상 지급</Text>
            </Pressable>
          </View>
        ) : null}
    </View>
  );
}
