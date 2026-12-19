import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Box, Empty, Muted } from '../components/ui';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';

export default function Notices() {
  const t = useTheme();
  const { notices } = useStore();
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      <Box>
        {notices.length ? notices.map((n) => (
          <View key={n.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: t.line }}>
            <Text style={{ color: t.ink, fontWeight: '700', fontSize: 16 }}>{n.title}</Text>
            <Muted>{n.created_at.slice(0, 10)}</Muted>
            <Text style={{ color: t.ink, fontSize: 15, lineHeight: 22, marginTop: 6 }}>{n.body}</Text>
          </View>
        )) : <Empty text="아직 공지가 없어요." />}
      </Box>
    </ScrollView>
  );
}
