import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORIES, CATEGORY_ICON, Campaign, dday, ddText, won } from '../lib/data';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';

export function Thumb({ c, size, radius = 14 }: { c: Partial<Campaign>; size?: number; radius?: number }) {
  const bg = CATEGORIES[c.category ?? '기타'] ?? CATEGORIES['기타'];
  return (
    <View style={[{ backgroundColor: bg, borderRadius: radius, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, size ? { width: size, height: size } : { aspectRatio: 1, width: '100%' }]}>
      {c.image_url ? (
        <Image source={{ uri: c.image_url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <Ionicons name={(CATEGORY_ICON[c.category ?? '기타'] ?? 'star-outline') as any} size={size ? size * 0.45 : 54} color="#fff" />
      )}
    </View>
  );
}

export function CampaignCard({ c, width }: { c: Campaign; width: number }) {
  const t = useTheme();
  const { counts, likes, toggleLike, myApps, session } = useStore();
  const n = dday(c.deadline);
  const mine = myApps.find((a) => a.campaign_id === c.id);
  const liked = likes.has(c.id);
  const like = async () => {
    if (!session) return router.push('/login');
    try {
      await toggleLike(c.id);
    } catch (e: any) {
      Alert.alert('찜하지 못했어요', e?.message ?? '');
    }
  };
  return (
    <Pressable style={{ width }} onPress={() => router.push(`/campaign/${c.id}`)} accessibilityRole="button" accessibilityLabel={c.title}>
      <View>
        <Thumb c={c} />
        <View style={st.badges}>
          <Text style={[st.tag, { backgroundColor: '#fff', color: '#1a1408' }]}>{c.kind}</Text>
          {c.channels.map((x) => (
            <Text key={x} style={st.tag}>{x === '인스타그램' ? '인스타' : x}</Text>
          ))}
        </View>
        <Text style={[st.dd, { backgroundColor: n != null && n < 0 ? '#555' : t.red }]}>{ddText(n)}</Text>
        <Pressable onPress={like} hitSlop={8} style={st.heart} accessibilityRole="button" accessibilityLabel={liked ? '찜 해제' : '찜하기'}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={26} color={liked ? '#e5484d' : '#fff'} />
        </Pressable>
      </View>
      <Text numberOfLines={2} style={[st.title, { color: t.ink }]}>
        {mine ? <Text style={{ color: t.gold }}>[{mine.status === '접수' ? '신청 완료' : mine.status}] </Text> : null}
        {c.title}
      </Text>
      <Text numberOfLines={1} style={{ color: t.gold, fontWeight: '700', fontSize: 13 }}>{won(c.value) || c.reward}</Text>
      <Text style={{ color: t.mute, fontSize: 13 }}>
        신청 <Text style={{ color: t.ink, fontWeight: '700' }}>{counts[c.id] ?? 0}</Text> / {c.slots}명 · {c.area}
      </Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  badges: { position: 'absolute', left: 8, top: 8, right: 44, flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tag: { fontSize: 12, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: 'rgba(26,20,8,0.82)', color: '#f3d27a', overflow: 'hidden' },
  dd: { position: 'absolute', left: 8, bottom: 8, color: '#fff', fontWeight: '800', fontSize: 12, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  heart: { position: 'absolute', right: 4, top: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 8, fontSize: 15, fontWeight: '600', lineHeight: 20 },
});
