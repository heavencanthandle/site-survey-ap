import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as db from '../db';
import { colors } from './ui';
import type { Area } from '../types';

/** Pick the room/area that new photos and measurements are tagged to. */
export function AreaBar({ jobId, areas, value, onChange, onAdded }: {
  jobId: string; areas: Area[]; value: string | null; onChange: (id: string | null) => void; onAdded: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  async function add() {
    if (!name.trim()) return setAdding(false);
    await db.addArea(jobId, name.trim());
    setName(''); setAdding(false); onAdded();
  }

  const chip = (id: string | null, label: string) => (
    <Pressable key={id ?? 'none'} onPress={() => onChange(id)} style={{
      paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, marginRight: 6, borderWidth: 1,
      borderColor: value === id ? colors.accent : colors.line, backgroundColor: value === id ? colors.accent : colors.card,
    }}>
      <Text style={{ color: value === id ? '#fff' : colors.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ marginVertical: 8 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {chip(null, 'Whole site')}
        {areas.map((a) => chip(a.id, a.name))}
        {adding ? (
          <TextInput autoFocus value={name} onChangeText={setName} onSubmitEditing={add} onBlur={add}
            placeholder="Area name" style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingHorizontal: 12, minWidth: 120, backgroundColor: colors.card }} />
        ) : (
          <Pressable onPress={() => setAdding(true)} style={{ paddingVertical: 6, paddingHorizontal: 12 }}>
            <Text style={{ color: colors.accent, fontWeight: '600' }}>+ Area</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
