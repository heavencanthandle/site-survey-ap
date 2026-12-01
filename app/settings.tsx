import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { getAccessToken, saveToken, signOut, useGoogleSignIn } from '../src/sync/googleAuth';
import { syncAll } from '../src/sync/drive';
import { Button, Card, H, Muted, Screen, colors } from '../src/components/ui';

export default function Settings() {
  const { request, response, promptAsync, configured } = useGoogleSignIn();
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState('');

  useEffect(() => { getAccessToken().then((t) => setSignedIn(!!t)); }, []);
  useEffect(() => {
    if (response?.type === 'success' && response.authentication?.accessToken) {
      const a = response.authentication;
      saveToken(a.accessToken, a.expiresIn ?? 3600, a.refreshToken ?? undefined).then(() => setSignedIn(true));
    }
  }, [response]);

  async function sync() {
    setBusy(true); setLog('');
    try {
      const r = await syncAll(setLog);
      setLog(`Done. ${r.jobs} job(s) synced, ${r.uploaded} file(s) uploaded, ${r.transcripts} transcript(s) received.`);
    } catch (e: any) {
      if (String(e.message).includes('Not signed in') || String(e.message).includes('401')) setSignedIn(false);
      setLog(`Sync failed: ${e.message}`);
    } finally { setBusy(false); }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card>
          <H>Google Drive</H>
          <Muted>Jobs upload to a "SiteSurvey" folder in your Drive. The app can only see files it made.</Muted>
          {!configured && <Text style={{ color: colors.danger, marginTop: 8 }}>Google client id not set. See docs/SETUP.md.</Text>}
          {signedIn ? (
            <>
              <Button title={busy ? 'Syncing...' : 'Sync now'} onPress={sync} disabled={busy} />
              <Button title="Sign out" kind="secondary" onPress={async () => { await signOut(); setSignedIn(false); }} />
            </>
          ) : (
            <Button title="Sign in with Google" onPress={() => promptAsync()} disabled={!request || !configured} />
          )}
          {log ? <Text style={{ marginTop: 8, color: colors.text }}>{log}</Text> : null}
        </Card>
      </ScrollView>
    </Screen>
  );
}
