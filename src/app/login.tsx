import * as AppleAuthentication from 'expo-apple-authentication';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Field, Muted } from '../components/ui';
import { appleAvailable, signInWithApple, signInWithKakao, signInWithNaver } from '../lib/auth';
import { configured, DEMO, supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';

const fmtBizNo = (v: string) => { const d = v.replace(/[^0-9]/g, ''); return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5, 10)}`; };

export default function Login() {
  const t = useTheme();
  const { refresh } = useStore();
  const signup = useLocalSearchParams<{ mode?: string }>().mode === 'signup';
  const verb = signup ? '가입하기' : '시작하기';
  const [apple, setApple] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [type, setType] = useState<'리뷰어' | '업체'>('리뷰어');
  const [bizName, setBizName] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [bizNo, setBizNo] = useState('');
  const [freeReq, setFreeReq] = useState(true);
  useEffect(() => { appleAvailable().then(setApple); }, []);

  const run = async (name: string, fn: () => Promise<boolean>) => {
    if (!configured) return Alert.alert('설정이 필요해요', '서버 주소가 아직 연결되지 않았어요.');
    const asBiz = signup && type === '업체';
    if (asBiz && !bizName.trim()) return Alert.alert('업체명을 입력해 주세요.');
    if (asBiz && !/^[0-9\-\s+]{9,}$/.test(bizPhone.trim())) return Alert.alert('담당자 연락처를 숫자로 입력해 주세요.');
    if (asBiz && bizNo.replace(/[^0-9]/g, '').length !== 10) return Alert.alert('사업자등록번호 10자리를 입력해 주세요.', '예: 123-45-67890');
    setBusy(name);
    try {
      if (await fn()) {
        if (asBiz) {
          if (DEMO) require('../lib/demo').demoSignIn('newbiz');
          const { data } = await supabase.auth.getUser();
          const uid = data.user?.id;
          if (uid) {
            const { data: p } = await supabase.from('profiles').select('biz_status, free_review').eq('id', uid).maybeSingle();
            const cur = (p as { biz_status?: string } | null)?.biz_status ?? '';
            if (freeReq && !(p as { free_review?: string } | null)?.free_review) await supabase.from('profiles').update({ free_review: '신청' }).eq('id', uid);
            if (cur === '' || cur === '거절') await supabase.from('profiles').update({ biz_status: '신청', biz_name: bizName.trim(), phone: bizPhone.trim(), biz_no: fmtBizNo(bizNo) }).eq('id', uid);
          }
        }
        await refresh();
        router.back();
        if (asBiz) Alert.alert('업체 가입 신청을 받았어요', `관리자가 확인하고 승인하면, 내 활동 탭에서 모집 공고를 올릴 수 있어요.${freeReq ? '\n무료 리뷰 1건도 신청되었어요. 담당자가 연락드릴게요.' : ''}`);
      }
    } catch (e: any) {
      Alert.alert('로그인하지 못했어요', e?.message ?? '잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 24, paddingTop: 40 }}>
      <Stack.Screen options={{ title: signup ? '회원가입' : '로그인' }} />
      <View style={st.logo}><Text style={st.logoText}>JH</Text></View>
      <Text style={[st.title, { color: t.ink }]}>제이에이치 리뷰어스</Text>
      <Text style={{ color: t.mute, textAlign: 'center', marginTop: 6, marginBottom: 24 }}>{signup ? '카카오나 네이버 계정으로 버튼 한 번이면 가입돼요.\n따로 아이디나 비밀번호를 만들 필요가 없어요.' : '카카오나 네이버로 로그인하고 체험단·기자단에 신청하세요.\n처음이시면 로그인과 함께 바로 가입돼요.'}</Text>

      {signup ? (
        <View style={{ marginBottom: 12 }}>
          <Text style={{ color: t.ink, fontWeight: '800', fontSize: 16, marginBottom: 8 }}>어떤 회원으로 가입하시나요?</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['리뷰어', '업체'] as const).map((k) => (
              <Pressable key={k} onPress={() => setType(k)} style={[st.type, { borderColor: type === k ? t.dark : t.line, backgroundColor: type === k ? t.dark : t.card }]} accessibilityRole="radio" accessibilityState={{ checked: type === k }}>
                <Text style={{ color: type === k ? t.darkInk : t.ink, fontWeight: '800', fontSize: 17 }}>{k}</Text>
                <Text style={{ color: type === k ? t.darkInk : t.mute, fontSize: 13, marginTop: 4, textAlign: 'center' }}>{k === '리뷰어' ? '체험단·기자단에 신청해요' : '모집 공고를 올려요'}</Text>
              </Pressable>
            ))}
          </View>
          {type === '업체' ? (
            <>
              <Field label="업체명" value={bizName} onChangeText={setBizName} placeholder="예: 미사 브런치 카페" />
              <Field label="담당자 연락처" value={bizPhone} onChangeText={setBizPhone} keyboardType="phone-pad" placeholder="예: 010-1234-5678" autoComplete="tel" />
              <Field label="사업자등록번호" value={bizNo} onChangeText={setBizNo} keyboardType="number-pad" placeholder="예: 123-45-67890" />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: t.soft }}>
                <Switch value={freeReq} onValueChange={setFreeReq} trackColor={{ true: t.yel }} accessibilityLabel="첫 리뷰 1건 무료 신청" />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.ink, fontWeight: '800' }}>첫 리뷰 1건 무료 신청</Text>
                  <Text style={{ color: t.mute, fontSize: 13, marginTop: 2 }}>처음 가입한 업체는 블로그 리뷰 1건을 리뷰어스가 무료로 진행해 드려요. 담당자가 연락드려요.</Text>
                </View>
              </View>
              <Muted style={{ marginTop: 6 }}>관리자가 확인한 뒤 승인하면 공고를 올릴 수 있어요.</Muted>
            </>
          ) : null}
        </View>
      ) : null}

      <Pressable onPress={() => run('kakao', signInWithKakao)} style={[st.btn, { backgroundColor: '#FEE500' }]} accessibilityRole="button">
        {busy === 'kakao' ? <ActivityIndicator color="#191919" /> : <Text style={[st.btnText, { color: '#191919' }]}>{`카카오로 ${verb}`}</Text>}
      </Pressable>
      <Pressable onPress={() => run('naver', signInWithNaver)} style={[st.btn, { backgroundColor: '#03C75A' }]} accessibilityRole="button">
        {busy === 'naver' ? <ActivityIndicator color="#fff" /> : <Text style={[st.btnText, { color: '#fff' }]}>{`네이버로 ${verb}`}</Text>}
      </Pressable>
      {apple && Platform.OS === 'ios' ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={12}
          style={{ height: 52, marginTop: 12 }}
          onPress={() => run('apple', signInWithApple)}
        />
      ) : null}

      <Muted style={{ textAlign: 'center', marginTop: 24, lineHeight: 20 }}>
        로그인하면{' '}
        <Text style={{ color: t.gold, fontWeight: '700' }} onPress={() => router.push('/terms')}>이용약관</Text>과{' '}
        <Text style={{ color: t.gold, fontWeight: '700' }} onPress={() => router.push('/privacy')}>개인정보처리방침</Text>에 동의하게 됩니다.
      </Muted>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  logo: { alignSelf: 'center', width: 64, height: 64, borderRadius: 18, backgroundColor: '#1a1408', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#e9c25a', fontWeight: '900', fontSize: 26 },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center', marginTop: 16 },
  btn: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  btnText: { fontSize: 17, fontWeight: '700' },
  type: { flex: 1, borderWidth: 2, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center' },
});
