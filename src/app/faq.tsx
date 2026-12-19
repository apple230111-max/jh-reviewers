import React, { useState } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { Box } from '../components/ui';
import { FAQ } from '../lib/data';
import { useTheme } from '../lib/theme';

export default function Faq() {
  const t = useTheme();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      <Box>
        {FAQ.map(([q, a], i) => (
          <Pressable key={q} onPress={() => setOpen(open === i ? null : i)} style={{ paddingVertical: 14, borderBottomWidth: i < FAQ.length - 1 ? 1 : 0, borderColor: t.line }} accessibilityState={{ expanded: open === i }}>
            <Text style={{ color: t.ink, fontWeight: '700', fontSize: 15 }}>Q. {q}</Text>
            {open === i ? <Text style={{ color: t.mute, fontSize: 15, lineHeight: 22, marginTop: 8 }}>{a}</Text> : null}
          </Pressable>
        ))}
      </Box>
    </ScrollView>
  );
}
