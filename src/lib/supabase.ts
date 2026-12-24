import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// .env 파일의 값 (README 참고)
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
export const configured = DEMO || (!!SUPABASE_URL && !!SUPABASE_ANON_KEY);

const realClient = () => createClient(SUPABASE_URL || 'https://example.supabase.co', SUPABASE_ANON_KEY || 'missing', {
  auth: {
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});

// 웹 미리보기(EXPO_PUBLIC_DEMO=1)에서는 실제 서버 대신 예시 데이터로 움직입니다.
export const supabase: ReturnType<typeof realClient> = DEMO ? require('./demo').demoClient : realClient();

if (Platform.OS !== 'web' && !DEMO) {
  AppState.addEventListener('change', (s) => {
    if (s === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
