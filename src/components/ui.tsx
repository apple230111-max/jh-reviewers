import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { useTheme } from '../lib/theme';

export function Btn({ title, onPress, disabled, dark, busy, style }: { title: string; onPress: () => void; disabled?: boolean; dark?: boolean; busy?: boolean; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [s.btn, { backgroundColor: dark ? t.dark : t.gold, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}
    >
      {busy ? <ActivityIndicator color={dark ? t.darkInk : t.onGold} /> : <Text style={[s.btnText, { color: dark ? t.darkInk : t.onGold }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field({ label, ...p }: TextInputProps & { label: string }) {
  const t = useTheme();
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={[s.label, { color: t.ink }]}>{label}</Text>
      <TextInput
        placeholderTextColor={t.mute}
        {...p}
        style={[s.input, { color: t.ink, backgroundColor: t.card, borderColor: t.line }, p.multiline && { minHeight: 96, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

export function Box({ title, children, style }: { title?: string; children: React.ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <View style={[s.box, { backgroundColor: t.card, borderColor: t.line }, style]}>
      {title ? <Text style={[s.boxTitle, { color: t.ink }]}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, { backgroundColor: on ? t.ink : t.card, borderColor: on ? t.ink : t.line }]}
    >
      <Text style={{ color: on ? t.bg : t.ink, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ label, onPress, right }: { label: string; onPress: () => void; right?: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[s.row, { borderColor: t.line }]}>
      <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600', flex: 1 }}>{label}</Text>
      {right ? <Text style={{ color: t.mute, marginRight: 6 }}>{right}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={t.mute} />
    </Pressable>
  );
}

export function Muted({ children, style }: { children: React.ReactNode; style?: any }) {
  const t = useTheme();
  return <Text style={[{ color: t.mute, fontSize: 13 }, style]}>{children}</Text>;
}

export function Empty({ text }: { text: string }) {
  const t = useTheme();
  return <Text style={{ color: t.mute, textAlign: 'center', padding: 40, lineHeight: 22 }}>{text}</Text>;
}

export const s = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, marginTop: 16 },
  btnText: { fontSize: 17, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, minHeight: 46 },
  box: { marginHorizontal: 16, marginTop: 12, borderRadius: 14, padding: 16, borderWidth: 1 },
  boxTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', marginRight: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16, borderBottomWidth: 1, minHeight: 56 },
});
