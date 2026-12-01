import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import * as db from '../db';
import { displayMeasure } from '../export/exportJob';
import { arMeasureAvailable } from '../measure/ar';
import { parseLength } from '../units';
import { Button, Card, Chips, Field, Muted, colors } from './ui';
import type { Area, Job, MeasureKind, Measurement } from '../types';

const KINDS: { key: MeasureKind; label: string }[] = [
  { key: 'length', label: 'Length' }, { key: 'width', label: 'Width' }, { key: 'height', label: 'Height' },
  { key: 'depth', label: 'Depth' }, { key: 'area', label: 'Area (sq ft)' }, { key: 'other', label: 'Other' },
];

/** Tape-measure entry. Accepts 12' 6 1/2", 150.5, 3.2m. Area is entered in square feet. */
export function MeasureForm({ jobId, areaId, questionId = null, onSaved, onCancel }: {
  jobId: string; areaId: string | null; questionId?: string | null; onSaved: () => void; onCancel?: () => void;
}) {
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<MeasureKind>('length');
  const [raw, setRaw] = useState('');
  const [notes, setNotes] = useState('');

  const parsed = kind === 'area' ? (parseFloat(raw) > 0 ? parseFloat(raw) * 144 : null) : parseLength(raw);

  async function save() {
    if (parsed == null) return Alert.alert('Can\'t read that value', 'Try 12\' 6 1/2", 150.5, or 3.2m');
    await db.addMeasurement({ jobId, areaId, questionId, label: label || kind, kind, valueIn: parsed, method: 'tape', confidence: null, photoId: null, notes });
    setLabel(''); setRaw(''); setNotes('');
    onSaved();
  }

  return (
    <View style={{ marginTop: 6 }}>
      <Field label="Label (e.g. North wall, W1 width)" value={label} onChangeText={setLabel} />
      <Chips options={KINDS} value={kind} onChange={setKind} />
      <View style={{ height: 8 }} />
      <Field label={kind === 'area' ? 'Square feet' : 'Value (12\' 6 1/2" · 150.5 · 3.2m)'} value={raw} onChangeText={setRaw}
        keyboardType="default" autoCapitalize="none" />
      {raw ? <Muted>{parsed == null ? 'Not recognized' : `= ${kind === 'area' ? (parsed / 144).toFixed(1) + ' sq ft' : displayMeasure({ valueIn: parsed, kind } as Measurement)}`}</Muted> : null}
      <Field label="Notes" value={notes} onChangeText={setNotes} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button title="Save" onPress={save} disabled={parsed == null} /></View>
        {onCancel ? <View style={{ flex: 1 }}><Button title="Cancel" kind="secondary" onPress={onCancel} /></View> : null}
      </View>
    </View>
  );
}

export function MeasureTab({ job, areas, areaId }: { job: Job; areas: Area[]; areaId: string | null }) {
  const [list, setList] = useState<Measurement[]>([]);
  const load = useCallback(() => { db.listMeasurements(job.id).then(setList); }, [job.id]);
  useEffect(load, [load]);
  const areaName = (id: string | null) => areas.find((a) => a.id === id)?.name ?? 'Whole site';

  return (
    <FlatList
      contentContainerStyle={{ padding: 12 }}
      keyboardShouldPersistTaps="handled"
      data={list}
      keyExtractor={(m) => m.id}
      ListHeaderComponent={
        <Card>
          <Muted>Tagging to: {areaName(areaId)}</Muted>
          <MeasureForm jobId={job.id} areaId={areaId} onSaved={load} />
          <Button title="AR measure (coming soon)" kind="secondary" disabled={!arMeasureAvailable}
            onPress={() => {}} />
        </Card>
      }
      renderItem={({ item }) => (
        <Pressable onLongPress={() => Alert.alert('Delete measurement?', item.label, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: async () => { await db.deleteMeasurement(item.id, job.id); load(); } },
        ])}>
          <Card>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>{item.label}: {displayMeasure(item)}</Text>
            <Muted>{areaName(item.areaId)} · {item.kind} · {item.method}{item.notes ? ` · ${item.notes}` : ''}</Muted>
          </Card>
        </Pressable>
      )}
    />
  );
}
