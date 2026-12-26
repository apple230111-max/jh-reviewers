import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Box, Muted } from '../components/ui';
import { GRADES } from '../lib/data';
import { useTheme } from '../lib/theme';

export default function Grades() {
  const t = useTheme();
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      <Box>
        <Muted style={{ fontSize: 14, marginBottom: 8 }}>리뷰를 성실히 완료할수록 등급이 올라가요. 높은 등급은 선정 때 우선 검토합니다.</Muted>
        {GRADES.map(([name, min, color]) => (
          <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: t.line }}>
            <Text style={{ backgroundColor: color, color: '#1a1408', fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' }}>{name}</Text>
            <Text style={{ color: t.ink, fontSize: 15 }}>{min === 0 ? "회원가입하면 바로" : `완료한 리뷰 ${min}건 이상`}</Text>
          </View>
        ))}
      </Box>
    </ScrollView>
  );
}
