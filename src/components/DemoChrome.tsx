import React, { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Alert, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { DEMO_USERS, DemoRole, demoRole, demoSignIn, demoSignOut } from '../lib/demo';
import { useStore } from '../lib/store';

type Btn = { text?: string; style?: string; onPress?: (...a: any[]) => any };
type Dlg = { title: string; message?: string; buttons: Btn[] };
let push: ((d: Dlg) => void) | null = null;
// 웹에서는 Alert.alert가 아무것도 하지 않아서, 미리보기에서는 화면 안 대화상자로 바꿉니다.
Alert.alert = (title, message, buttons) => { push?.({ title: title ?? '', message: message ?? undefined, buttons: buttons?.length ? (buttons as Btn[]) : [{ text: '확인' }] }); };

const ROLES: [DemoRole | 'out', string][] = [['out', '로그아웃'], ['reviewer', '리뷰어'], ['business', '업체'], ['admin', '관리자']];

/** 미리보기 표시 줄(맨 위)과 대화상자 */
export function DemoChrome() {
  const [dlg, setDlg] = useState<Dlg | null>(null);
  const { session } = useStore();
  const role = session ? demoRole() : null;
  useEffect(() => { push = setDlg; return () => { push = null; }; }, []);
  // 앱을 켰을 때 나오는 시작 화면(스플래시)을 미리보기에서도 보여 줌
  const [splash, setSplash] = useState(true);
  const [fade] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!splash) return;
    fade.setValue(1);
    const id = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: false }).start(() => setSplash(false)), 1500);
    return () => clearTimeout(id);
  }, [splash, fade]);
  return (
    <>
      <View style={st.bar}>
        <Text style={st.barText}>미리보기 · 예시 데이터예요. 카카오·네이버 로그인, 사진 올리기, 실제 저장은 되지 않아요.</Text>
        <View style={st.roles}>
          <Text style={st.barText}>계정 바꿔 보기:</Text>
          {ROLES.map(([k, l]) => {
            const on = (k === 'out' && !role) || k === role;
            return (
              <Pressable key={k} onPress={() => (k === 'out' ? demoSignOut() : demoSignIn(k))} style={[st.role, on && st.roleOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={[st.roleText, on && { color: '#1a1408' }]}>{l}{k !== 'out' && DEMO_USERS[k].is_admin ? '' : ''}</Text>
              </Pressable>
            );
          })}
          <Pressable onPress={() => setSplash(true)} style={st.role} accessibilityRole="button"><Text style={st.roleText}>시작 화면</Text></Pressable>
        </View>
      </View>
      {splash ? (
        <Animated.View style={[st.splash, { opacity: fade }]} accessibilityLabel="제이에이치 리뷰어스 시작 화면">
          <Image source={require('../../assets/splash-logo.png')} style={{ width: 260, height: 260 }} contentFit="contain" />
        </Animated.View>
      ) : null}
      {dlg ? (
        <View style={st.back}>
          <View style={st.box}>
            <Text style={st.title}>{dlg.title}</Text>
            {dlg.message ? <Text style={st.msg}>{dlg.message}</Text> : null}
            <View style={st.btns}>
              {dlg.buttons.map((b, i) => (
                <Pressable key={i} onPress={() => { setDlg(null); b.onPress?.(); }} style={[st.btn, b.style === 'cancel' && st.btnCancel]} accessibilityRole="button">
                  <Text style={[st.btnText, b.style === 'destructive' && { color: '#d9403f' }, b.style === 'cancel' && { color: '#6b604a' }]}>{b.text ?? '확인'}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      ) : null}
    </>
  );
}

const st = StyleSheet.create({
  bar: { backgroundColor: '#1a1408', paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  barText: { color: '#e9c25a', fontSize: 13 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  role: { borderWidth: 1, borderColor: '#e9c25a', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, minHeight: 32, justifyContent: 'center' },
  roleOn: { backgroundColor: '#e9c25a' },
  roleText: { color: '#e9c25a', fontWeight: '700', fontSize: 13 },
  splash: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: '#E2B54A', alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 100 },
  box: { backgroundColor: '#fff', borderRadius: 16, padding: 20, width: '100%', maxWidth: 360 },
  title: { fontSize: 17, fontWeight: '800', color: '#1a1408' },
  msg: { fontSize: 15, color: '#4a4232', marginTop: 8, lineHeight: 21 },
  btns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 18 },
  btn: { paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', borderRadius: 10, backgroundColor: '#fbf1d9' },
  btnCancel: { backgroundColor: 'transparent' },
  btnText: { fontWeight: '800', fontSize: 15, color: '#94690a' },
});
