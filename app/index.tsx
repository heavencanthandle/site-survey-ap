import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import * as db from '../src/db';
import { jobTypeByKey } from '../src/surveys/templates';
import { Button, Card, Muted, Screen, colors } from '../src/components/ui';
import type { Job } from '../src/types';

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  useFocusEffect(useCallback(() => { db.listJobs().then(setJobs); }, []));

  return (
    <Screen style={{ padding: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button title="+ New job" onPress={() => router.push('/job/new')} /></View>
        <View style={{ flex: 1 }}><Button title="Sync" kind="secondary" onPress={() => router.push('/settings')} /></View>
      </View>
      <FlatList
        style={{ marginTop: 8 }}
        data={jobs}
        keyExtractor={(j) => j.id}
        ListEmptyComponent={<Muted>No jobs yet. Tap "New job" at the site.</Muted>}
        renderItem={({ item }) => (
          <Link href={{ pathname: '/job/[id]', params: { id: item.id } }} asChild>
            <Pressable>
              <Card>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>{item.clientName || 'Unnamed client'}</Text>
                <Muted>{jobTypeByKey(item.jobType).label} · {item.address || 'no address'}</Muted>
                <Muted>Updated {item.updatedAt.slice(0, 10)} · {item.syncedAt && item.syncedAt >= item.updatedAt ? 'Synced' : 'Not synced'}</Muted>
              </Card>
            </Pressable>
          </Link>
        )}
      />
    </Screen>
  );
}
