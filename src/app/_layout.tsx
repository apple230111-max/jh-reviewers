import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DEMO } from '../lib/supabase';
import { StoreProvider } from '../lib/store';
import { useTheme } from '../lib/theme';

function Nav() {
  const t = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: t.bg },
        headerTintColor: t.ink,
        headerTitleStyle: { fontWeight: '700' },
        headerBackTitle: '뒤로',
        contentStyle: { backgroundColor: t.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="campaign/[id]" options={{ title: '' , headerTransparent: true, headerTintColor: '#fff' }} />
      <Stack.Screen name="login" options={{ title: '로그인', presentation: 'modal' }} />
      <Stack.Screen name="notifications" options={{ title: '알림' }} />
      <Stack.Screen name="notices" options={{ title: '공지사항' }} />
      <Stack.Screen name="faq" options={{ title: '자주 묻는 질문' }} />
      <Stack.Screen name="guide" options={{ title: '리뷰 작성 가이드' }} />
      <Stack.Screen name="grades" options={{ title: '리뷰어 등급' }} />
      <Stack.Screen name="inquiry" options={{ title: '업체 가입·입점 문의' }} />
      <Stack.Screen name="privacy" options={{ title: '개인정보처리방침' }} />
      <Stack.Screen name="terms" options={{ title: '이용약관' }} />
      <Stack.Screen name="points" options={{ title: '적립금' }} />
      <Stack.Screen name="admin-points" options={{ title: '적립금 관리' }} />
      <Stack.Screen name="admin-campaign" options={{ title: '모집 공고 올리기' }} />
    </Stack>
  );
}

function DemoApp() {
  const { DemoChrome } = require('../components/DemoChrome');
  return <View style={{ flex: 1 }}><DemoChrome /><View style={{ flex: 1 }}><Nav /></View></View>;
}

export default function Root() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="auto" />
        {DEMO ? <DemoApp /> : <Nav />}
      </StoreProvider>
    </SafeAreaProvider>
  );
}
