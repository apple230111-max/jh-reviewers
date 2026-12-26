import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Switch, Text, View } from 'react-native';
import { Box, Btn, Chip, Field, Muted } from '../components/ui';
import { CATEGORIES, KINDS } from '../lib/data';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';

export default function Inquiry() {
  const t = useTheme();
  const { kind: preKind } = useLocalSearchParams<{ kind?: string }>();
  const { session, profile, refresh } = useStore();
  const biz = profile?.biz_status ?? '';
  const [f, setF] = useState({ company: '', person: '', phone: '', category: '맛집', kind: preKind === '광고대행' ? '광고대행' : '방문형', message: '' });
  const [bizNo, setBizNo] = useState('');
  const canFree = !profile?.free_review;
  const [freeReq, setFreeReq] = useState(true);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));
  const send = async () => {
    if (!session) return router.push('/login');
    if (!f.company.trim() || !f.person.trim() || !f.phone.trim()) return Alert.alert('업체명, 담당자 이름, 연락처를 입력해 주세요.');
    const joining = biz === '' || biz === '거절';
    const d = bizNo.replace(/[^0-9]/g, '');
    if (joining && d.length !== 10) return Alert.alert('사업자등록번호 10자리를 입력해 주세요.', '예: 123-45-67890');
    if (!agree) return Alert.alert('개인정보 수집·이용에 동의해 주세요.');
    setBusy(true);
    const { error } = await supabase.from('inquiries').insert({ ...f, user_id: session.user.id });
    setBusy(false);
    if (error) return Alert.alert('문의를 저장하지 못했어요', error.message);
    if (joining) {
      await supabase.from('profiles').update({ biz_status: '신청', biz_name: f.company.trim(), phone: f.phone.trim(), biz_no: `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}` }).eq('id', session.user.id);
      await refresh();
    }
    if (canFree && freeReq) { await supabase.from('profiles').update({ free_review: '신청' }).eq('id', session.user.id); await refresh(); }
    Alert.alert('업체 가입 신청을 받았어요', biz === '승인' ? '담당자가 곧 연락드릴게요.' : '담당자가 확인하고 승인하면, 내 활동 탭에서 직접 공고를 올릴 수 있어요.');
    router.back();
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ margin: 16, marginBottom: 0, padding: 16, borderRadius: 14, backgroundColor: t.dark }}>
          <Text style={{ color: t.darkInk, fontSize: 17, fontWeight: '800' }}>처음 가입한 업체는 블로그 1건 무료</Text>
          <Text style={{ color: t.darkInk, opacity: 0.85, marginTop: 6, fontSize: 14, lineHeight: 20 }}>업체로 가입할 때 무료 1건을 신청하시면, 블로그 리뷰 1건을 리뷰어스가 직접 무료로 진행해 드려요.</Text>
        </View>
        {biz ? (
          <View style={{ marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: t.soft }}>
            <Text style={{ color: t.ink, fontWeight: '700' }}>{biz === '승인' ? '업체 회원으로 승인되었어요. 내 활동 탭에서 공고를 올릴 수 있어요.' : biz === '신청' ? '업체 가입 신청을 확인하고 있어요. 승인되면 공고를 올릴 수 있어요.' : '업체 가입 신청이 승인되지 않았어요. 내용을 고쳐 다시 신청해 주세요.'}</Text>
          </View>
        ) : null}
        <Box>
          <Muted style={{ fontSize: 14 }}>매장이나 제품 홍보를 위해 체험단·기자단을 모집하고 싶은 업체는 남겨 주세요.</Muted>
          <Field label="업체명" value={f.company} onChangeText={set('company')} />
          <Field label="담당자 이름" value={f.person} onChangeText={set('person')} />
          <Field label="연락처" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
          {biz === '' || biz === '거절' ? <Field label="사업자등록번호" value={bizNo} onChangeText={setBizNo} keyboardType="number-pad" placeholder="예: 123-45-67890" /> : null}
          {canFree ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
              <Switch value={freeReq} onValueChange={setFreeReq} trackColor={{ true: t.yel }} accessibilityLabel="첫 리뷰 1건 무료 신청" />
              <Text style={{ flex: 1, color: t.ink, fontWeight: '700' }}>첫 리뷰 1건 무료 신청</Text>
            </View>
          ) : <Muted style={{ marginTop: 10 }}>무료 리뷰 1건: {profile?.free_review === '완료' ? '진행 완료' : '신청됨 · 담당자가 진행해 드려요'}</Muted>}
          <Text style={{ color: t.ink, fontWeight: '600', marginTop: 12 }}>분야</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
            {Object.keys(CATEGORIES).map((c) => <Chip key={c} label={c} on={f.category === c} onPress={() => set('category')(c)} />)}
          </ScrollView>
          <Text style={{ color: t.ink, fontWeight: '600', marginTop: 12 }}>원하는 방식</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            {[...KINDS, '광고대행', '아직 모르겠어요'].map((k) => <Chip key={k} label={k} on={f.kind === k} onPress={() => set('kind')(k)} />)}
          </View>
          <Field label="문의 내용" value={f.message} onChangeText={set('message')} multiline placeholder="매장 위치, 제품, 원하는 모집 인원과 시기 등" />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
            <Switch value={agree} onValueChange={setAgree} trackColor={{ true: t.yel }} />
            <Text style={{ flex: 1, color: t.mute, fontSize: 14 }}>상담 안내를 위해 업체명, 담당자 이름, 연락처를 수집·이용하는 데 동의합니다.</Text>
          </View>
          <Btn dark title={session ? (biz === '승인' ? '문의 남기기' : '입점 신청하기') : '로그인하고 입점 신청하기'} busy={busy} onPress={send} />
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
