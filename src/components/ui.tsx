import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewProps } from 'react-native';

export const colors = {
  bg: '#f6f5f2', card: '#ffffff', text: '#1d1d1b', muted: '#6b6b66', line: '#e2e0da',
  accent: '#d9822b', accentText: '#ffffff', danger: '#b3261e', ok: '#2e7d32',
};

export function Screen({ style, ...p }: ViewProps) {
  return <View style={[{ flex: 1, backgroundColor: colors.bg }, style]} {...p} />;
}

export function Card({ style, ...p }: ViewProps) {
  return <View style={[s.card, style]} {...p} />;
}

export function H({ children }: { children: React.ReactNode }) {
  return <Text style={s.h}>{children}</Text>;
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <Text style={{ color: colors.muted, fontSize: 13 }}>{children}</Text>;
}

export function Button({ title, onPress, kind = 'primary', disabled }: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger'; disabled?: boolean;
}) {
  const bg = kind === 'primary' ? colors.accent : kind === 'danger' ? colors.danger : colors.card;
  const fg = kind === 'secondary' ? colors.text : colors.accentText;
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
        kind === 'secondary' && { borderWidth: 1, borderColor: colors.line }]}>
      <Text style={{ color: fg, fontWeight: '600', fontSize: 15 }}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, ...p }: TextInputProps & { label: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} style={[s.input, p.multiline && { minHeight: 80, textAlignVertical: 'top' }]} {...p} />
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange }: {
  options: { key: T; label: string }[]; value: T | T[] | null; onChange: (k: T) => void;
}) {
  const isOn = (k: T) => (Array.isArray(value) ? value.includes(k) : value === k);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Pressable key={o.key} onPress={() => onChange(o.key)}
          style={[s.chip, isOn(o.key) && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
          <Text style={{ color: isOn(o.key) ? colors.accentText : colors.text, fontSize: 14 }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  h: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 8 },
  btn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', marginVertical: 4 },
  label: { fontSize: 13, color: colors.muted, marginBottom: 4 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 10, fontSize: 16, color: colors.text },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
});
