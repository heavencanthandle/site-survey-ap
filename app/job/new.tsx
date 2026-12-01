import { Picker } from '@react-native-picker/picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import * as db from '../../src/db';
import { JOB_TYPES } from '../../src/surveys/templates';
import { Button, Field, Screen, colors } from '../../src/components/ui';

export default function NewJob() {
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [jobType, setJobType] = useState(JOB_TYPES[0].key);
  const [notes, setNotes] = useState('');

  async function useHere() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Location permission denied');
    const pos = await Location.getCurrentPositionAsync({});
    setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    const [r] = await Location.reverseGeocodeAsync(pos.coords);
    if (r && !address) setAddress([r.streetNumber, r.street, r.city, r.region, r.postalCode].filter(Boolean).join(' '));
  }

  async function save() {
    const id = await db.createJob({
      clientName, clientPhone, clientEmail, address, notes, jobType,
      lat: coords?.lat ?? null, lng: coords?.lng ?? null,
    });
    router.replace({ pathname: '/job/[id]', params: { id } });
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 4 }}>Job type</Text>
        <View style={{ backgroundColor: colors.card, borderRadius: 8, borderWidth: 1, borderColor: colors.line, marginBottom: 12 }}>
          <Picker selectedValue={jobType} onValueChange={(v) => setJobType(v)}>
            {JOB_TYPES.map((t) => <Picker.Item key={t.key} label={t.label} value={t.key} />)}
          </Picker>
        </View>
        <Field label="Client name" value={clientName} onChangeText={setClientName} />
        <Field label="Phone" value={clientPhone} onChangeText={setClientPhone} keyboardType="phone-pad" />
        <Field label="Email" value={clientEmail} onChangeText={setClientEmail} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Address" value={address} onChangeText={setAddress} />
        <Button title={coords ? 'Location tagged ✓' : 'Use my location'} kind="secondary" onPress={useHere} />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
        <Button title="Create job" onPress={save} disabled={!clientName && !address} />
      </ScrollView>
    </Screen>
  );
}
