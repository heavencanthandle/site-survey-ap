import { Stack, useLocalSearchParams, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import * as db from '../../src/db';
import { deleteJobFiles } from '../../src/storage';
import { jobTypeByKey } from '../../src/surveys/templates';
import { Screen, colors } from '../../src/components/ui';
import { AreaBar } from '../../src/components/AreaBar';
import { SurveyTab } from '../../src/components/SurveyTab';
import { PhotosTab } from '../../src/components/PhotosTab';
import { MeasureTab } from '../../src/components/MeasureTab';
import { RecordTab } from '../../src/components/RecordTab';
import type { Area, Job } from '../../src/types';

const TABS = ['Survey', 'Photos', 'Measure', 'Talk'] as const;
type Tab = (typeof TABS)[number];

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [areas, setAreas] = useState<Area[]>([]);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('Survey');

  const load = useCallback(async () => {
    setJob(await db.getJob(id));
    setAreas(await db.listAreas(id));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  function confirmDelete() {
    Alert.alert('Delete job?', 'Removes it from this phone. Copies already synced to Drive stay there.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await db.deleteJob(id); deleteJobFiles(id); router.back(); } },
    ]);
  }

  if (!job) return null;
  return (
    <Screen>
      <Stack.Screen options={{
        title: job.clientName || 'Job',
        headerRight: () => <Pressable onPress={confirmDelete}><Text style={{ color: colors.danger }}>Delete</Text></Pressable>,
      }} />
      <View style={{ paddingHorizontal: 12, paddingTop: 4 }}>
        <Text style={{ color: colors.muted }}>{jobTypeByKey(job.jobType).label} · {job.address}</Text>
        <AreaBar jobId={id} areas={areas} value={areaId} onChange={setAreaId} onAdded={load} />
      </View>
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line, marginHorizontal: 12 }}>
        {TABS.map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, paddingVertical: 10, alignItems: 'center',
            borderBottomWidth: 3, borderColor: tab === t ? colors.accent : 'transparent' }}>
            <Text style={{ fontWeight: tab === t ? '700' : '400', color: colors.text }}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flex: 1 }}>
        {tab === 'Survey' && <SurveyTab job={job} areaId={areaId} />}
        {tab === 'Photos' && <PhotosTab job={job} areas={areas} areaId={areaId} />}
        {tab === 'Measure' && <MeasureTab job={job} areas={areas} areaId={areaId} />}
        {tab === 'Talk' && <RecordTab job={job} />}
      </View>
    </Screen>
  );
}
