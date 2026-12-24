import * as AppleAuthentication from 'expo-apple-authentication';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Muted } from '../components/ui';
import { appleAvailable, signInWithApple, signInWithKakao, signInWithNaver } from '../lib/auth';
import { configured } from '../lib/supabase';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';

export default function Login() {
  const t = useTheme();
  const { refresh } = useStore();
  const signup = useLocalSearchParams<{ mode?: string }>().mode === 'signup';
  const verb = signup ? '가입하기' : '시작하기';
  const [apple, setApple] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { appleAvailable().then(setApple); }, []);

  const run = async (name: string, fn: () => Promise<boolean>) => {
    if (!configured) return Alert.alert('설정이 필요해요', '서버 주소가 아직 연결되지 않았어요.');
    setBusy(name);
    try {
      if (await fn()) { await refresh(); router.back(); }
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
      <Text style={{ color: t.mute, textAlign: 'center', marginTop: 6, marginBottom: 32 }}>{signup ? '카카오나 네이버 계정으로 버튼 한 번이면 가입돼요.\n따로 아이디나 비밀번호를 만들 필요가 없어요.' : '카카오나 네이버로 로그인하고 체험단·기자단에 신청하세요.\n처음이시면 로그인과 함께 바로 가입돼요.'}</Text>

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
});
