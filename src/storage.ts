import { Directory, File, Paths } from 'expo-file-system';

/** All media lives under <app documents>/jobs/<jobId>/{photos,audio}/ */
export function jobDir(jobId: string, sub?: 'photos' | 'audio') {
  const dir = sub ? new Directory(Paths.document, 'jobs', jobId, sub) : new Directory(Paths.document, 'jobs', jobId);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

/** Copy a temp file (camera / recorder output) into the job folder. Returns the new uri. */
export function importFile(srcUri: string, jobId: string, sub: 'photos' | 'audio', name: string) {
  const dest = new File(jobDir(jobId, sub), name);
  if (dest.exists) dest.delete();
  new File(srcUri).copy(dest);
  return dest.uri;
}

export function deleteFile(uri: string | null) {
  if (!uri) return;
  const f = new File(uri);
  if (f.exists) f.delete();
}

export function deleteJobFiles(jobId: string) {
  const dir = new Directory(Paths.document, 'jobs', jobId);
  if (dir.exists) dir.delete();
}
