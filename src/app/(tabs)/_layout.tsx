import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';

export default function TabsLayout() {
  const t = useTheme();
  const { isAdmin } = useStore();
  const icon = (name: string) => ({ color, size }: { color: any; size: number }) => <Ionicons name={name as any} color={color} size={size} />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.gold,
        tabBarInactiveTintColor: t.mute,
        tabBarStyle: { backgroundColor: t.card, borderTopColor: t.line },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '홈', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="likes" options={{ title: '찜', tabBarIcon: icon('heart-outline') }} />
      <Tabs.Screen name="calendar" options={{ title: '일정', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="my" options={{ title: '내 활동', tabBarIcon: icon('person-outline') }} />
      <Tabs.Screen name="more" options={{ title: '더보기', tabBarIcon: icon('ellipsis-horizontal') }} />
      <Tabs.Screen name="admin" options={{ title: '관리자', tabBarIcon: icon('settings-outline'), href: isAdmin ? undefined : null }} />
    </Tabs>
  );
}
