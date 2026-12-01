import {
  AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus,
  useAudioRecorder, useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Text, TextInput, View } from 'react-native';
import * as db from '../db';
import { audioFileName } from '../export/exportJob';
import { deleteFile, importFile } from '../storage';
import { Button, Card, Muted, colors } from './ui';
import type { Job, Recording } from '../types';

const fmt = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const STATUS_LABEL: Record<Recording['transcriptStatus'], string> = {
  pending_pc: 'Waiting for PC transcription (sync, then run the PC tool)',
  transcribed: 'Transcript ready: check it, then confirm',
  confirmed: 'Transcript confirmed',
};

export function RecordTab({ job }: { job: Job }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 500);
  const [list, setList] = useState<Recording[]>([]);
  const [title, setTitle] = useState('');
  const load = useCallback(() => { db.listRecordings(job.id).then(setList); }, [job.id]);
  useEffect(load, [load]);

  async function start() {
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) return Alert.alert('Microphone permission needed');
    // Background recording keeps going if the screen locks or you switch apps.
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, allowsBackgroundRecording: true, shouldPlayInBackground: true } as any);
    await recorder.prepareToRecordAsync();
    recorder.record();
  }

  async function stop() {
    const durationMs = state.durationMillis;
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false } as any);
    if (!recorder.uri) return Alert.alert('Recording failed', 'No audio file was produced.');
    const id = db.newId();
    const uri = importFile(recorder.uri, job.id, 'audio', audioFileName(id));
    deleteFile(recorder.uri);
    await db.addRecording({ id, jobId: job.id, uri, durationMs, recordedAt: new Date().toISOString(), title: title || 'Conversation' });
    setTitle('');
    load();
  }

  return (
    <FlatList
      contentContainerStyle={{ padding: 12 }}
      keyboardShouldPersistTaps="handled"
      data={list}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={
        <Card>
          <Muted>Record in-person conversations. Tell the client you're recording. Transcripts are made on your PC after sync.</Muted>
          {!state.isRecording && (
            <TextInput value={title} onChangeText={setTitle} placeholder="Title (e.g. Walkthrough with owner)"
              style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 10, marginVertical: 8 }} />
          )}
          {state.isRecording ? (
            <>
              <Text style={{ fontSize: 32, textAlign: 'center', color: colors.danger, marginVertical: 8 }}>● {fmt(state.durationMillis)}</Text>
              <Button title="Stop & save" kind="danger" onPress={stop} />
            </>
          ) : (
            <Button title="Start recording" onPress={start} />
          )}
        </Card>
      }
      renderItem={({ item }) => <RecordingCard rec={item} onChange={load} />}
    />
  );
}

function RecordingCard({ rec, onChange }: { rec: Recording; onChange: () => void }) {
  const player = useAudioPlayer(rec.uri ? { uri: rec.uri } : null);
  const status = useAudioPlayerStatus(player);
  const [showText, setShowText] = useState(false);

  async function confirm() {
    Alert.alert('Transcript accurate?', 'Mark it confirmed. You can also delete the audio to save space; the transcript stays.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm, keep audio', onPress: async () => { await db.updateRecording(rec.id, { transcriptStatus: 'confirmed' }); onChange(); } },
      { text: 'Confirm, delete audio', style: 'destructive', onPress: async () => {
        deleteFile(rec.uri);
        await db.updateRecording(rec.id, { transcriptStatus: 'confirmed', uri: null });
        onChange();
      } },
    ]);
  }

  return (
    <Card>
      <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>{rec.title}</Text>
      <Muted>{rec.recordedAt.slice(0, 16).replace('T', ' ')} · {fmt(rec.durationMs)} · {rec.uri ? 'audio on phone' : 'audio deleted'}</Muted>
      <Muted>{STATUS_LABEL[rec.transcriptStatus]}</Muted>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {rec.uri ? <View style={{ flex: 1 }}><Button title={status.playing ? 'Pause' : 'Play'} kind="secondary"
          onPress={() => (status.playing ? player.pause() : player.play())} /></View> : null}
        {rec.transcript ? <View style={{ flex: 1 }}><Button title={showText ? 'Hide text' : 'Transcript'} kind="secondary" onPress={() => setShowText(!showText)} /></View> : null}
      </View>
      {showText ? <Text style={{ marginTop: 8, color: colors.text }}>{rec.transcript}</Text> : null}
      {rec.transcriptStatus === 'transcribed' ? <Button title="Confirm transcript" onPress={confirm} /> : null}
    </Card>
  );
}
