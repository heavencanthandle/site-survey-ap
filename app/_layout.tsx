import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { migrate } from '../src/db';
import { colors } from '../src/components/ui';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { migrate().then(() => setReady(true)).catch((e) => setError(String(e))); }, []);

  if (error) return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><Text>Database error: {error}</Text></View>;
  if (!ready) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: colors.bg }, headerShadowVisible: false }}>
        <Stack.Screen name="index" options={{ title: 'Jobs' }} />
        <Stack.Screen name="job/new" options={{ title: 'New job' }} />
        <Stack.Screen name="job/[id]" options={{ title: 'Job' }} />
        <Stack.Screen name="settings" options={{ title: 'Sync & settings' }} />
      </Stack>
    </>
  );
}
