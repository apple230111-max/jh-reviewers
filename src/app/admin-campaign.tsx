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
  const [bal, setBal] = useState<number | null>(null);
  const [rewardedAny, setRewardedAny] = useState(false);
  useEffect(() => { if (editing) supabase.from('applications').select('*').eq('campaign_id', editing.id).then(({ data }) => setRewardedAny(((data as { rewarded_at?: string | null }[]) ?? []).some((a) => a.rewarded_at))); }, [editing]);
  useEffect(() => { if (!isAdmin) supabase.rpc('my_withdrawable').then(({ data }) => setBal(typeof data === 'number' ? data : 0)); }, [isAdmin]);
  const per = Number(f.points.replace(/[^0-9]/g, '')) || 0;
  const need = per * (Number(f.slots) || 0);
  const costText = per ? `리뷰어를 선정할 때마다 ${per.toLocaleString('ko-KR')}원이 내 적립금에서 리뷰어에게 넘어가요. 모집 ${Number(f.slots) || 0}명을 모두 선정하면 ${need.toLocaleString('ko-KR')}원이 필요해요.${bal != null && !editing ? ` 지금 쓸 수 있는 잔액은 ${bal.toLocaleString('ko-KR')}원이에요. 올리면 이 금액이 묶이고, 선정할 때 리뷰어에게 넘어가요.` : ''}`
    : '리뷰어 1명에게 줄 적립금을 정해 주세요. 선정할 때 내 적립금에서 리뷰어에게 넘어가요.';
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
    if (!isAdmin && !f.points.trim()) return Alert.alert('리뷰어 1명에게 줄 적립금을 적어 주세요.', '적립금 없이 제품·서비스만 제공하면 0을 적어 주세요.');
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
        reward_points: Number(f.points.replace(/[^0-9]/g, '')) || 0,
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
            <Text style={{ color: t.ink }}>{editing ? '공고를 고치면 다시 관리자 확인을 거쳐요. 확인 전까지는 홈에서 잠시 내려가요.' : '올린 공고는 관리자가 확인한 뒤 홈에 공개돼요.'}</Text>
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
          <Field label="리뷰어 1명에게 줄 적립금(원)" value={f.points} onChangeText={set('points')} keyboardType="number-pad" placeholder="예: 10000" editable={!(editing && !isAdmin && rewardedAny)} />
          {editing && !isAdmin && rewardedAny ? <Muted style={{ marginTop: 4 }}>이미 적립금을 받은 리뷰어가 있어서 1명 적립금은 바꿀 수 없어요.</Muted> : null}
          {!isAdmin ? <Text style={{ color: !editing && need > (bal ?? 0) && per ? t.red : t.mute, marginTop: 6, fontSize: 14 }}>{costText}</Text> : <Muted style={{ marginTop: 6 }}>업체 공고는 선정 때 업체 적립금에서 넘어가요. 회사 공고는 관리자 탭에서 리뷰 확인 후 지급해요.</Muted>}
          <Btn dark title={editing ? (isAdmin ? '고친 내용 저장' : '고치고 다시 검토 요청') : isAdmin ? '공고 올리기' : '검토 요청하고 올리기'} busy={busy} onPress={save} />
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
