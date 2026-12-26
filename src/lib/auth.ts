import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { DEMO, SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from './supabase';

/** 웹 미리보기: 실제 카카오·네이버 대신 예시 리뷰어 계정으로 로그인 */
async function demoLogin() {
  require('./demo').demoSignIn('reviewer');
  return true;
}

WebBrowser.maybeCompleteAuthSession();

const NAVER_CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_CLIENT_ID ?? '';

function param(url: string, key: string) {
  const q = url.split('?')[1]?.split('#')[0] ?? '';
  return new URLSearchParams(q).get(key);
}

/** 카카오 로그인: Supabase 기본 카카오 연결을 사용 */
export async function signInWithKakao() {
  if (DEMO) return demoLogin();
  const redirectTo = Linking.createURL('auth');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'kakao',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) throw error ?? new Error('카카오 로그인 주소를 만들지 못했어요.');
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type !== 'success') return false;
  const code = param(res.url, 'code');
  if (!code) throw new Error(param(res.url, 'error_description') ?? '카카오 로그인이 취소되었어요.');
  const ex = await supabase.auth.exchangeCodeForSession(code);
  if (ex.error) throw ex.error;
  return true;
}

/** 네이버 로그인: supabase/functions/naver-auth 함수를 거쳐 로그인 */
export async function signInWithNaver() {
  if (DEMO) return demoLogin();
  if (!NAVER_CLIENT_ID) throw new Error('네이버 로그인 설정이 아직 안 되어 있어요.');
  const state = Crypto.randomUUID();
  const callback = `${SUPABASE_URL}/functions/v1/naver-auth/callback`;
  const authUrl =
    'https://nid.naver.com/oauth2.0/authorize?' +
    new URLSearchParams({ response_type: 'code', client_id: NAVER_CLIENT_ID, redirect_uri: callback, state }).toString();
  const res = await WebBrowser.openAuthSessionAsync(authUrl, 'jhreviewers://naver');
  if (res.type !== 'success') return false;
  const code = param(res.url, 'code');
  if (!code || param(res.url, 'state') !== state) throw new Error('네이버 로그인이 취소되었어요.');
  const r = await fetch(`${SUPABASE_URL}/functions/v1/naver-auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ code, state }),
  });
  const body = await r.json();
  if (!r.ok || !body.token_hash) throw new Error(body.error ?? '네이버 로그인에 실패했어요.');
  const v = await supabase.auth.verifyOtp({ token_hash: body.token_hash, type: 'magiclink' });
  if (v.error) throw v.error;
  return true;
}

/** 애플 로그인: 아이폰에서만 (애플 심사 4.8 기준) */
export const appleAvailable = () => (Platform.OS === 'ios' ? AppleAuthentication.isAvailableAsync() : Promise.resolve(false));

export async function signInWithApple() {
  const raw = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
  try {
    const cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    });
    if (!cred.identityToken) throw new Error('애플 로그인 정보를 받지 못했어요.');
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken, nonce: raw });
    if (error) throw error;
    const name = [cred.fullName?.familyName, cred.fullName?.givenName].filter(Boolean).join('');
    if (name) {
      const { data } = await supabase.auth.getUser();
      if (data.user) await supabase.from('profiles').update({ name }).eq('id', data.user.id).eq('name', '');
    }
    return true;
  } catch (e: any) {
    if (e?.code === 'ERR_REQUEST_CANCELED') return false;
    throw e;
  }
}

export async function signOut() {
  await supabase.auth.signOut();
}

/** 애플 로그인 회원이면 탈퇴 직전에 애플에서 새 code 를 받아 둡니다 (애플 연결 끊기용) */
async function appleCodeForDeletion(): Promise<string | null> {
  if (DEMO || Platform.OS !== 'ios') return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user?.identities?.some((i) => i.provider === 'apple')) return null;
  try {
    const cred = await AppleAuthentication.signInAsync({ requestedScopes: [] });
    return cred.authorizationCode ?? null;
  } catch (e: any) {
    if (e?.code === 'ERR_REQUEST_CANCELED') throw new Error('애플 확인을 취소해서 탈퇴하지 않았어요.');
    throw e;
  }
}

export async function deleteAccount() {
  // 탈퇴가 막히는 이유가 있으면 애플 확인 창을 띄우기 전에 먼저 알려 줍니다
  const { data: block, error: be } = await supabase.rpc('my_leave_block');
  if (be) throw be;
  if (block) throw new Error(block as string);
  const appleCode = await appleCodeForDeletion();
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  if (appleCode) {
    // 탈퇴는 이미 끝났으니, 애플 연결 끊기가 실패해도 탈퇴를 되돌리지는 않습니다
    await fetch(`${SUPABASE_URL}/functions/v1/apple-revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify({ code: appleCode }),
    }).catch(() => undefined);
  }
  await supabase.auth.signOut();
}
