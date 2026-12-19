import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Box, Empty } from '../components/ui';
import { useNotifications } from '../lib/notifications';
import { useTheme } from '../lib/theme';

export default function Notifications() {
  const t = useTheme();
  const { list, seen, markAll } = useNotifications();
  useEffect(() => { const id = setTimeout(markAll, 1200); return () => clearTimeout(id); }, [markAll]);
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      <Box>
        {list.length ? list.map((n) => (
          <Pressable key={n.key} disabled={!n.campaignId} onPress={() => n.campaignId && router.push(`/campaign/${n.campaignId}`)} style={{ flexDirection: 'row', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderColor: t.line }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: seen.includes(n.key) ? 'transparent' : t.red }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.ink, fontWeight: '700', fontSize: 15 }}>{n.title}</Text>
              <Text style={{ color: t.mute, fontSize: 14, marginTop: 2 }}>{n.body}</Text>
            </View>
          </Pressable>
        )) : <Empty text="새 알림이 없어요." />}
      </Box>
    </ScrollView>
  );
}
