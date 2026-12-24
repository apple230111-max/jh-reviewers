import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Box, Btn, Chip, Field, Muted } from '../components/ui';
import { AREAS, CATEGORIES, CHANNELS, KINDS, Kind, localDate } from '../lib/data';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export default function AdminCampaign() {
  const t = useTheme();
  const { refresh, isAdmin, isBusiness, profile, ownCampaigns, campaigns } = useStore();
  // id가 있으면 수정 화면 (업체는 자기 공고만)
  const editId = useLocalSearchParams<{ id?: string }>().id;
  const editing = editId ? [...ownCampaigns, ...campaigns].find((c) => c.id === editId) : undefined;
  const [kind, setKind] = useState<Kind>(editing?.kind ?? '방문형');
  const [category, setCategory] = useState(editing?.category ?? '맛집');
  const [area, setArea] = useState(editing?.area ?? '서울');
  const [channels, setChannels] = useState<string[]>(editing?.channels ?? ['블로그']);
  const [img, setImg] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [f, setF] = useState(editing ? {
    title: editing.title, brand: editing.brand ?? '', region: editing.region ?? '', slots: String(editing.slots), value: editing.value ? String(editing.value) : '',
    deadline: editing.deadline, announce: editing.announce ?? '', use_until: editing.use_until ?? '', review_due: editing.review_due ?? '',
    reward: editing.reward ?? '', mission: editing.mission ?? '', keywords: (editing.keywords ?? []).join(', '), points: editing.reward_points ? String(editing.reward_points) : '',
  } : { title: '', brand: profile?.biz_name ?? '', region: '', slots: '', value: '', deadline: '', announce: '', use_until: '', review_due: '', reward: '', mission: '', keywords: '', points: '' });
  const [busy, setBusy] = useState(false);
  const [fee, setFee] = useState(0);
  useEffect(() => { supabase.from('app_settings').select('*').eq('key', 'campaign_fee').maybeSingle().then(({ data }) => setFee(Number((data as { value?: string } | null)?.value || 0))); }, []);
  const freeUsed = ownCampaigns.some((c) => c.fee_status === '무료' && c.id !== editing?.id);
  const costText = editing?.fee_status ? '이 공고는 비용 처리가 끝났어요. 고쳐도 다시 차감되지 않아요.'
    : !freeUsed ? '첫 공고 1건은 무료예요. 공개될 때 무료로 처리돼요.'
    : fee ? `공고가 공개될 때 적립금에서 ${fee.toLocaleString('ko-KR')}원이 차감돼요. 적립금이 부족하면 공개되지 않으니 먼저 충전해 주세요.`
    : '공고 비용은 담당자가 안내해 드려요.';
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
      let image_url: string | null = editing?.image_url ?? null;
      if (img) {
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
        const buf = await (await fetch(img.uri)).arrayBuffer();
        const up = await supabase.storage.from('campaign-images').upload(path, buf, { contentType: img.mimeType ?? 'image/jpeg' });
        if (up.error) throw up.error;
        image_url = supabase.storage.from('campaign-images').getPublicUrl(path).data.publicUrl;
      }
      const row = {
        kind, category, area, channels, title: f.title.trim(), brand: f.brand.trim(), region: f.region.trim(),
        slots: Number(f.slots), value: Number(f.value) || 0, deadline: f.deadline,
        announce: f.announce || null, use_until: f.use_until || null, review_due: f.review_due || null,
        reward: f.reward.trim(), mission: f.mission.trim(), keywords: f.keywords.split(',').map((s) => s.trim()).filter(Boolean), image_url,
        ...(isAdmin ? { reward_points: Number(f.points.replace(/[^0-9]/g, '')) || 0 } : {}),
      };
      const { error } = editing ? await supabase.from('campaigns').update(row).eq('id', editing.id) : await supabase.from('campaigns').insert(row);
      if (error) throw error;
      await refresh();
      if (isAdmin) Alert.alert(editing ? '공고를 고쳤어요' : '공고를 올렸어요');
      else Alert.alert(editing ? '고친 공고를 보냈어요' : '공고를 보냈어요', '관리자가 확인한 뒤 홈에 공개돼요. 내 활동 탭에서 상태를 볼 수 있어요.');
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
        <Stack.Screen options={{ title: editing ? '모집 공고 고치기' : '모집 공고 올리기' }} />
        {!isAdmin ? (
          <View style={{ marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: t.soft }}>
            <Text style={{ color: t.ink }}>{editing ? '공고를 고치면 다시 관리자 확인을 거쳐요. 확인 전까지는 홈에서 잠시 내려가요.' : '올린 공고는 관리자가 확인한 뒤 홈에 공개돼요. 처음 가입한 업체는 블로그 1건이 무료예요.'}</Text>
            <Text style={{ color: t.gold, marginTop: 6, fontWeight: '700' }}>{costText}</Text>
            {editing?.review_status === '반려' && editing.review_note ? <Text style={{ color: t.red, marginTop: 6 }}>반려 사유: {editing.review_note}</Text> : null}
          </View>
        ) : null}
        <Box>
          {lab('구분')}{chips(KINDS, kind, setKind)}
          {lab('분야')}{chips(Object.keys(CATEGORIES), category, setCategory)}
          <Field label="공고 제목" value={f.title} onChangeText={set('title')} placeholder="예: 강남 브런치 카페 2인 방문 체험" />
          <Field label="업체·브랜드명" value={f.brand} onChangeText={set('brand')} />
          {lab('대표 사진')}
          <Pressable onPress={pick} style={{ marginTop: 6, height: 140, width: 140, borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {img ? <Image source={{ uri: img.uri }} style={{ width: 140, height: 140 }} /> : editing?.image_url ? <Image source={{ uri: editing.image_url }} style={{ width: 140, height: 140 }} /> : <Muted>사진 고르기</Muted>}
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
          {isAdmin ? <Field label="리뷰 보상 적립금(원, 관리자만)" value={f.points} onChangeText={set('points')} keyboardType="number-pad" placeholder="예: 10000 · 보상 지급 때 기본 금액으로 채워져요" /> : null}
          <Btn dark title={editing ? (isAdmin ? '고친 내용 저장' : '고치고 다시 검토 요청') : isAdmin ? '공고 올리기' : '검토 요청하고 올리기'} busy={busy} onPress={save} />
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
