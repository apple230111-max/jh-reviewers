import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DEMO } from '../lib/supabase';
import { StoreProvider } from '../lib/store';
import { useTheme } from '../lib/theme';

// 앱을 켜면 시작 화면 로고가 1.5초 정도 보이도록: 자동으로 바로 사라지지 않게 막고, 1.5초 뒤 부드럽게 숨김
if (!DEMO) {
  SplashScreen.preventAutoHideAsync().catch(() => {});
  SplashScreen.setOptions({ duration: 300, fade: true });
  setTimeout(() => { SplashScreen.hideAsync().catch(() => {}); }, 1500);
}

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
      <Stack.Screen
        name="campaign/[id]"
        options={{
          title: '',
          headerTransparent: true,
          // 사진 위에서도 잘 보이도록 흰 동그라미 위의 검정 화살표
          headerLeft: () => (
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', marginLeft: 4 }} accessibilityRole="button" accessibilityLabel="뒤로">
              <Ionicons name="arrow-back" size={24} color="#1a1408" />
            </Pressable>
          ),
        }}
      />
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
      <Stack.Screen name="admin-members" options={{ title: '회원·업체 목록' }} />
      <Stack.Screen name="biz-applicants" options={{ title: '신청자 보기·선정' }} />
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
