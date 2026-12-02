import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Alert } from 'react-native';
import * as db from './db';
import { importFile } from './storage';
import { photoFileName } from './export/exportJob';

/** Take (or pick) photos and save them to the job, tagged to area / question. Returns count saved. */
export async function capturePhotos(opts: {
  jobId: string; areaId: string | null; questionId?: string | null; fromLibrary?: boolean;
}): Promise<number> {
  let result: ImagePicker.ImagePickerResult;
  if (opts.fromLibrary) {
    result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 0.8, exif: true });
  } else {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert('Camera permission needed'); return 0; }
    result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, exif: true });
  }
  if (result.canceled) return 0;

  let lat: number | null = null, lng: number | null = null;
  try {
    const pos = await Location.getLastKnownPositionAsync();
    if (pos) { lat = pos.coords.latitude; lng = pos.coords.longitude; }
  } catch {}

  for (const asset of result.assets) {
    const id = db.newId();
    const uri = importFile(asset.uri, opts.jobId, 'photos', photoFileName(id));
    await db.addPhoto({
      id, jobId: opts.jobId, areaId: opts.areaId, questionId: opts.questionId ?? null,
      uri, caption: '', takenAt: new Date().toISOString(), lat, lng,
    });
  }
  return result.assets.length;
}
