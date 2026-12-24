import { router } from 'expo-router';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Muted, Row } from '../../components/ui';
import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';

export default function More() {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { notices } = useStore();
  const group = (rows: [string, string, string?][]) => (
    <View style={{ marginHorizontal: 16, marginTop: 12, borderRadius: 14, borderWidth: 1, borderColor: t.line, backgroundColor: t.card, overflow: 'hidden' }}>
      {rows.map(([l, href, r]) => <Row key={href} label={l} right={r} onPress={() => router.push(href as any)} />)}
    </View>
  );
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: ins.top + 16, paddingBottom: 40 }}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: t.ink, marginHorizontal: 16 }}>더보기</Text>
      {group([['공지사항', '/notices', notices.length ? `${notices.length}건` : undefined], ['자주 묻는 질문', '/faq'], ['리뷰 작성 가이드', '/guide'], ['리뷰어 등급 안내', '/grades']])}
      {group([['업체 가입·입점 문의', '/inquiry', '첫 1건 무료']])}
      {group([['이용약관', '/terms'], ['개인정보처리방침', '/privacy']])}
      <Muted style={{ marginHorizontal: 16, marginTop: 16 }}>제이에이치 리뷰어스는 주식회사 제이에이치비즈니스컨설팅이 운영합니다.</Muted>
    </ScrollView>
  );
}
