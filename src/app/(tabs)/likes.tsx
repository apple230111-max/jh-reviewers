import React from 'react';
import { FlatList, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CampaignCard } from '../../components/CampaignCard';
import { Btn, Empty } from '../../components/ui';
import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';
import { router } from 'expo-router';

export default function Likes() {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { campaigns, likes, session } = useStore();
  const list = campaigns.filter((c) => likes.has(c.id));
  const cardW = (Math.min(width, 900) - 44) / 2;
  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      data={list}
      numColumns={2}
      keyExtractor={(c) => c.id}
      columnWrapperStyle={{ paddingHorizontal: 16, gap: 12 }}
      contentContainerStyle={{ paddingBottom: 32, rowGap: 18 }}
      ListHeaderComponent={
        <View style={{ paddingTop: ins.top + 16, paddingHorizontal: 16, paddingBottom: 8 }}>
          <Text style={{ fontSize: 26, fontWeight: '800', color: t.ink }}>찜한 공고</Text>
          <Text style={{ color: t.mute, marginTop: 4 }}>마음에 드는 공고를 모아 두고 마감 전에 신청하세요.</Text>
        </View>
      }
      renderItem={({ item }) => <CampaignCard c={item} width={cardW} />}
      ListEmptyComponent={
        session ? <Empty text={'아직 찜한 공고가 없어요.\n공고 사진의 하트를 눌러 모아 보세요.'} /> : (
          <View style={{ padding: 16 }}><Empty text="로그인하면 찜한 공고를 볼 수 있어요." /><Btn title="로그인" onPress={() => router.push('/login')} /></View>
        )
      }
    />
  );
}
