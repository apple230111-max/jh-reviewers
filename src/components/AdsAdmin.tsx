import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useStore } from '../lib/store';
import { DEMO, supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';
import { Box, Btn, Field, Muted } from './ui';

/** 관리자: 홈 배너 광고 올리기, 노출·숨기기, 삭제 */
export function AdsAdmin() {
  const t = useTheme();
  const { ads, refresh } = useStore();
  const [img, setImg] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [f, setF] = useState({ title: '', link: '' });
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [3, 1], quality: 0.85 });
    if (!r.canceled) setImg(r.assets[0]);
  };
  const save = async () => {
    if (!img) return Alert.alert('광고 사진을 골라 주세요', '가로 1200 × 세로 400 픽셀(3:1)을 권장해요.');
    if (!f.title.trim()) return Alert.alert('광고 이름을 적어 주세요', '예: 미사 브런치 카페 오픈 이벤트');
    const link = f.link.trim();
    if (link && !/^https:\/\/\S+$/.test(link)) return Alert.alert('링크 주소를 확인해 주세요', 'https:// 로 시작하는 주소만 넣을 수 있어요.');
    setBusy(true);
    try {
      let url = img.uri;
      if (!DEMO) {
        const path = `ads/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
        const buf = await (await fetch(img.uri)).arrayBuffer();
        const up = await supabase.storage.from('campaign-images').upload(path, buf, { contentType: img.mimeType ?? 'image/jpeg' });
        if (up.error) throw up.error;
        url = supabase.storage.from('campaign-images').getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from('ads').insert({ title: f.title.trim(), image_url: url, link_url: link, active: true });
      if (error) throw error;
      setImg(null); setF({ title: '', link: '' });
      await refresh();
      Alert.alert('광고를 올렸어요', '홈 화면 공지 배너 자리에 바로 보여요.');
    } catch (e: any) {
      Alert.alert('올리지 못했어요', e?.message ?? '');
    } finally {
      setBusy(false);
    }
  };
  const toggle = async (id: string, active: boolean) => {
    const { error } = await supabase.from('ads').update({ active }).eq('id', id);
    if (error) Alert.alert('저장하지 못했어요', error.message); else refresh();
  };
  const del = (id: string, title: string) =>
    Alert.alert('광고 삭제', `"${title}" 광고를 삭제할까요? 되돌릴 수 없어요.`, [
      { text: '아니요', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => { const { error } = await supabase.from('ads').delete().eq('id', id); if (error) Alert.alert('삭제하지 못했어요', error.message); else refresh(); } },
    ]);

  return (
    <Box title={`홈 배너 광고 · 노출 ${ads.filter((a) => a.active).length}개`}>
      <Muted>홈 화면 공지 배너 자리에 보여요. 여러 개면 옆으로 넘겨 보고, 광고가 공지보다 앞에 나와요. 권장 사진 크기는 가로 1200 × 세로 400 픽셀(3:1)이에요.</Muted>
      <Pressable onPress={pick} accessibilityRole="button" style={{ marginTop: 10, aspectRatio: 3, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: t.line, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {img ? <Image source={{ uri: img.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Muted>광고 사진 고르기 (3:1)</Muted>}
      </Pressable>
      <Field label="광고 이름" value={f.title} onChangeText={(v) => setF((o) => ({ ...o, title: v }))} placeholder="예: 미사 브런치 카페 오픈 이벤트" />
      <Field label="누르면 열 주소 (선택)" value={f.link} onChangeText={(v) => setF((o) => ({ ...o, link: v }))} keyboardType="url" autoCapitalize="none" placeholder="예: https://smartstore.naver.com/..." />
      <Btn dark title="광고 올리기" busy={busy} onPress={save} />
      {ads.map((a) => (
        <View key={a.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', borderTopWidth: 1, borderColor: t.line, paddingVertical: 10, marginTop: 8 }}>
          <Image source={{ uri: a.image_url }} style={{ width: 90, height: 30, borderRadius: 4, opacity: a.active ? 1 : 0.4 }} contentFit="cover" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.ink, fontWeight: '700' }} numberOfLines={1}>{a.title || '이름 없음'}</Text>
            <Text style={{ color: t.mute, fontSize: 13 }} numberOfLines={1}>{a.active ? '노출 중' : '숨김'}{a.link_url ? ` · ${a.link_url}` : ' · 링크 없음'}</Text>
          </View>
          <Pressable onPress={() => toggle(a.id, !a.active)} hitSlop={8} accessibilityRole="button"><Text style={{ color: t.gold, fontWeight: '700' }}>{a.active ? '숨기기' : '노출'}</Text></Pressable>
          <Pressable onPress={() => del(a.id, a.title)} hitSlop={8} accessibilityRole="button"><Text style={{ color: t.red }}>삭제</Text></Pressable>
        </View>
      ))}
    </Box>
  );
}
