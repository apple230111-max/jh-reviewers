import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Box, Btn, Chip, Field, Muted } from '../components/ui';
import { AREAS, CATEGORIES, CHANNELS, KINDS, Kind, localDate } from '../lib/data';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export default function AdminCampaign() {
  const t = useTheme();
  const { refresh, isAdmin, isBusiness, profile } = useStore();
  const [kind, setKind] = useState<Kind>('방문형');
  const [category, setCategory] = useState('맛집');
  const [area, setArea] = useState('서울');
  const [channels, setChannels] = useState<string[]>(['블로그']);
  const [img, setImg] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [f, setF] = useState({ title: '', brand: profile?.biz_name ?? '', region: '', slots: '', value: '', deadline: '', announce: '', use_until: '', review_due: '', reward: '', mission: '', keywords: '' });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!r.canceled) setImg(r.assets[0]);
  };

  const save = async () => {
    if (!isAdmin && !isBusiness) return Alert.alert('관리자나 승인된 업체만 공고를 올릴 수 있어요.');
    if (!f.title.trim() || !Number(f.slots) || !isDate(f.deadline)) return Alert.alert('제목, 모집 인원, 신청 마감일(예: 2027-01-31)은 꼭 입력해 주세요.');
    for (const k of ['announce', 'use_until', 'review_due'] as const) if (f[k] && !isDate(f[k])) return Alert.alert('날짜는 2027-01-31 형식으로 입력해 주세요.');
    if (!channels.length) return Alert.alert('리뷰 채널을 하나 이상 골라 주세요.');
    setBusy(true);
    try {
      let image_url: string | null = null;
      if (img) {
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
        const buf = await (await fetch(img.uri)).arrayBuffer();
        const up = await supabase.storage.from('campaign-images').upload(path, buf, { contentType: img.mimeType ?? 'image/jpeg' });
        if (up.error) throw up.error;
        image_url = supabase.storage.from('campaign-images').getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from('campaigns').insert({
        kind, category, area, channels, title: f.title.trim(), brand: f.brand.trim(), region: f.region.trim(),
        slots: Number(f.slots), value: Number(f.value) || 0, deadline: f.deadline,
        announce: f.announce || null, use_until: f.use_until || null, review_due: f.review_due || null,
        reward: f.reward.trim(), mission: f.mission.trim(), keywords: f.keywords.split(',').map((s) => s.trim()).filter(Boolean), image_url,
      });
      if (error) throw error;
      await refresh();
      if (isAdmin) Alert.alert('공고를 올렸어요');
      else Alert.alert('공고를 보냈어요', '관리자가 확인한 뒤 홈에 공개돼요. 내 활동 탭에서 상태를 볼 수 있어요.');
      router.back();
    } catch (e: any) {
      Alert.alert('저장하지 못했어요', e?.message ?? '');
    } finally {
      setBusy(false);
    }
  };

  const chips = <T extends string>(arr: readonly T[], v: T | T[], on: (x: T) => void) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, marginTop: 6 }}>
      {arr.map((x) => <Chip key={x} label={x} on={Array.isArray(v) ? v.includes(x) : v === x} onPress={() => on(x)} />)}
    </View>
  );
  const lab = (s: string) => <Text style={{ color: t.ink, fontWeight: '600', marginTop: 14 }}>{s}</Text>;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {!isAdmin ? (
          <View style={{ marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: t.soft }}>
            <Text style={{ color: t.ink }}>올린 공고는 관리자가 확인한 뒤 홈에 공개돼요. 처음 가입한 업체는 블로그 1건이 무료예요.</Text>
          </View>
        ) : null}
        <Box>
          {lab('구분')}{chips(KINDS, kind, setKind)}
          {lab('분야')}{chips(Object.keys(CATEGORIES), category, setCategory)}
          <Field label="공고 제목" value={f.title} onChangeText={set('title')} placeholder="예: 강남 브런치 카페 2인 방문 체험" />
          <Field label="업체·브랜드명" value={f.brand} onChangeText={set('brand')} />
          {lab('대표 사진')}
          <Pressable onPress={pick} style={{ marginTop: 6, height: 140, width: 140, borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {img ? <Image source={{ uri: img.uri }} style={{ width: 140, height: 140 }} /> : <Muted>사진 고르기</Muted>}
          </Pressable>
          {lab('리뷰 채널')}{chips(CHANNELS, channels, (x) => setChannels((L) => (L.includes(x) ? L.filter((y) => y !== x) : [...L, x])))}
          {lab('지역')}{chips(AREAS, area, setArea)}
          <Field label="상세 지역" value={f.region} onChangeText={set('region')} placeholder="예: 강남구 역삼동" />
          <Field label="모집 인원" value={f.slots} onChangeText={set('slots')} keyboardType="number-pad" />
          <Field label="제공 금액(원)" value={f.value} onChangeText={set('value')} keyboardType="number-pad" placeholder="60000" />
          <Field label="신청 마감일" value={f.deadline} onChangeText={set('deadline')} placeholder={localDate()} />
          <Field label="선정 발표일" value={f.announce} onChangeText={set('announce')} placeholder="2027-01-05" />
          <Field label={kind === '기자단' ? '활동 기간 끝' : '체험 기간 끝'} value={f.use_until} onChangeText={set('use_until')} placeholder="2027-01-20" />
          <Field label="리뷰 마감일" value={f.review_due} onChangeText={set('review_due')} placeholder="2027-01-25" />
          <Field label="제공 내역" value={f.reward} onChangeText={set('reward')} multiline />
          <Field label="미션" value={f.mission} onChangeText={set('mission')} multiline placeholder="예: 사진 15장 이상, 1,000자 이상, 지도 첨부" />
          <Field label="키워드 (쉼표로 구분)" value={f.keywords} onChangeText={set('keywords')} />
          <Btn dark title={isAdmin ? '공고 올리기' : '검토 요청하고 올리기'} busy={busy} onPress={save} />
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
