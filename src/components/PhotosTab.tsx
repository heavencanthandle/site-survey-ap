import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import * as db from '../db';
import { capturePhotos } from '../capture';
import { allQuestions } from '../surveys/templates';
import { deleteFile } from '../storage';
import { Button, Muted, colors } from './ui';
import type { Area, Job, Photo } from '../types';

export function PhotosTab({ job, areas, areaId }: { job: Job; areas: Area[]; areaId: string | null }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const { width } = useWindowDimensions();
  const size = (width - 12 * 2 - 6 * 2) / 3;
  const load = useCallback(() => { db.listPhotos(job.id).then(setPhotos); }, [job.id]);
  useEffect(load, [load]);
  const qs = allQuestions(job.jobType);
  const areaName = (id: string | null) => areas.find((a) => a.id === id)?.name ?? 'Whole site';

  function details(p: Photo) {
    Alert.alert(areaName(p.areaId), [qs.find((q) => q.id === p.questionId)?.text, p.takenAt.slice(0, 16).replace('T', ' ')].filter(Boolean).join('\n'), [
      { text: 'Close' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await db.db.runAsync('DELETE FROM photos WHERE id = ?', p.id); deleteFile(p.uri); load();
      } },
    ]);
  }

  return (
    <View style={{ flex: 1, padding: 12 }}>
      <Muted>New photos tag to: {areaName(areaId)}</Muted>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button title="Take photo" onPress={async () => { await capturePhotos({ jobId: job.id, areaId }); load(); }} /></View>
        <View style={{ flex: 1 }}><Button title="From gallery" kind="secondary" onPress={async () => { await capturePhotos({ jobId: job.id, areaId, fromLibrary: true }); load(); }} /></View>
      </View>
      <FlatList
        data={photos}
        numColumns={3}
        keyExtractor={(p) => p.id}
        columnWrapperStyle={{ gap: 6 }}
        contentContainerStyle={{ gap: 6, paddingTop: 8 }}
        renderItem={({ item }) => (
          <Pressable onPress={() => details(item)}>
            <Image source={{ uri: item.uri }} style={{ width: size, height: size, borderRadius: 6, backgroundColor: colors.line }} />
            <Text numberOfLines={1} style={{ width: size, fontSize: 11, color: colors.muted }}>{areaName(item.areaId)}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}
