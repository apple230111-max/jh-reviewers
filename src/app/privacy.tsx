import React from 'react';
import { ScrollView, Text } from 'react-native';
import { PRIVACY } from '../lib/legal';
import { useTheme } from '../lib/theme';

export default function Privacy() {
  const t = useTheme();
  return <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}><Text style={{ color: t.ink, fontSize: 15, lineHeight: 24 }}>{PRIVACY}</Text></ScrollView>;
}
