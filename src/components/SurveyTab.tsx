import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import * as db from '../db';
import { capturePhotos } from '../capture';
import { sectionsFor, type Question } from '../surveys/templates';
import { Button, Card, Chips, H, Muted, colors } from './ui';
import { MeasureForm } from './MeasureTab';
import type { Answer, Job, Measurement, Photo } from '../types';
import { displayMeasure } from '../export/exportJob';

export function SurveyTab({ job, areaId }: { job: Job; areaId: string | null }) {
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [measures, setMeasures] = useState<Measurement[]>([]);
  const [openMeasure, setOpenMeasure] = useState<string | null>(null);

  const load = useCallback(async () => {
    const a = await db.listAnswers(job.id);
    setAnswers(Object.fromEntries(a.map((x) => [x.questionId, x])));
    setPhotos(await db.listPhotos(job.id));
    setMeasures(await db.listMeasurements(job.id));
  }, [job.id]);
  useEffect(() => { load(); }, [load]);

  const sections = sectionsFor(job.jobType);
  const total = sections.reduce((n, s) => n + s.questions.length, 0);
  const done = sections.flatMap((s) => s.questions).filter((q) =>
    answers[q.id]?.value || photos.some((p) => p.questionId === q.id) || measures.some((m) => m.questionId === q.id)).length;

  async function set(q: Question, value: string) {
    setAnswers((prev) => ({ ...prev, [q.id]: { ...(prev[q.id] ?? { jobId: job.id, questionId: q.id, note: '', updatedAt: '' }), value } }));
    await db.saveAnswer(job.id, q.id, value, answers[q.id]?.note ?? '');
  }

  function renderInput(q: Question) {
    const v = answers[q.id]?.value ?? '';
    switch (q.type) {
      case 'yesno':
        return <Chips options={[{ key: 'Yes', label: 'Yes' }, { key: 'No', label: 'No' }, { key: 'Unsure', label: 'Unsure' }]}
          value={v || null} onChange={(k) => set(q, v === k ? '' : k)} />;
      case 'select':
        return <Chips options={q.options!.map((o) => ({ key: o, label: o }))} value={v || null} onChange={(k) => set(q, v === k ? '' : k)} />;
      case 'multi': {
        const arr: string[] = v ? JSON.parse(v) : [];
        return <Chips options={q.options!.map((o) => ({ key: o, label: o }))} value={arr}
          onChange={(k) => set(q, JSON.stringify(arr.includes(k) ? arr.filter((x) => x !== k) : [...arr, k]))} />;
      }
      case 'text':
      case 'number':
        return <TextInput defaultValue={v} multiline={q.type === 'text'} keyboardType={q.type === 'number' ? 'numeric' : 'default'}
          onEndEditing={(e) => set(q, e.nativeEvent.text)} placeholder={q.unit ?? ''}
          style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 8, fontSize: 15 }} />;
      case 'photo': {
        const n = photos.filter((p) => p.questionId === q.id).length;
        return (
          <View>
            <Muted>{n} photo(s)</Muted>
            <Button title="Take photo" kind="secondary" onPress={async () => { await capturePhotos({ jobId: job.id, areaId, questionId: q.id }); load(); }} />
          </View>
        );
      }
      case 'measure': {
        const list = measures.filter((m) => m.questionId === q.id);
        return (
          <View>
            {list.map((m) => <Text key={m.id} style={{ color: colors.text }}>• {m.label}: {displayMeasure(m)}</Text>)}
            {openMeasure === q.id
              ? <MeasureForm jobId={job.id} areaId={areaId} questionId={q.id} onSaved={() => { setOpenMeasure(null); load(); }} onCancel={() => setOpenMeasure(null)} />
              : <Button title="+ Measurement" kind="secondary" onPress={() => setOpenMeasure(q.id)} />}
          </View>
        );
      }
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 12 }} keyboardShouldPersistTaps="handled">
      <Muted>{done} of {total} answered</Muted>
      {sections.map((s) => (
        <View key={s.title} style={{ marginTop: 12 }}>
          <H>{s.title}</H>
          {s.questions.map((q) => (
            <Card key={q.id}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 6 }}>{q.text}</Text>
              {q.help ? <Muted>{q.help}</Muted> : null}
              {renderInput(q)}
            </Card>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}
