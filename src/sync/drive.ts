// One-way push of each job to Google Drive, plus pulling back transcripts the PC wrote.
//
// Drive layout (My Drive):
//   SiteSurvey/
//     <job folder>/            see jobFolderName()
//       job.json               full structured data (overwritten each sync)
//       SUMMARY.md             readable summary (overwritten each sync)
//       photos/<id>.jpg        uploaded once
//       audio/<id>.m4a         uploaded once; PC transcribes it
//       transcripts/<id>.txt   empty placeholder made by the phone; the PC tool fills it in
import { File } from 'expo-file-system';
import * as db from '../db';
import { audioFileName, buildExport, jobFolderName, photoFileName, transcriptFileName } from '../export/exportJob';
import { getAccessToken } from './googleAuth';

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const ROOT_NAME = 'SiteSurvey';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

class Drive {
  constructor(private token: string) {}

  private async req(url: string, init: RequestInit = {}) {
    const res = await fetch(url, { ...init, headers: { Authorization: `Bearer ${this.token}`, ...(init.headers || {}) } });
    if (!res.ok) throw new Error(`Drive ${res.status}: ${await res.text()}`);
    return res;
  }

  async find(name: string, parentId: string | null, mime?: string): Promise<string | null> {
    const esc = name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    let q = `name = '${esc}' and trashed = false`;
    if (parentId) q += ` and '${parentId}' in parents`;
    if (mime) q += ` and mimeType = '${mime}'`;
    const res = await this.req(`${API}/files?fields=files(id)&q=${encodeURIComponent(q)}`);
    const data = await res.json();
    return data.files?.[0]?.id ?? null;
  }

  /** Find or create a folder; cached in drive_files so we don't search every time. */
  async folder(cacheKey: string, name: string, parentId: string | null): Promise<string> {
    const cached = await db.getDriveId(cacheKey);
    if (cached) return cached;
    let id = await this.find(name, parentId, FOLDER_MIME);
    if (!id) {
      const res = await this.req(`${API}/files?fields=id`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mimeType: FOLDER_MIME, parents: parentId ? [parentId] : undefined }),
      });
      id = (await res.json()).id as string;
    }
    await db.setDriveId(cacheKey, id);
    return id;
  }

  private async createMeta(name: string, parentId: string, mimeType: string) {
    const res = await this.req(`${API}/files?fields=id`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, parents: [parentId], mimeType }),
    });
    return (await res.json()).id as string;
  }

  /** Create or overwrite a small text file. */
  async putText(cacheKey: string, name: string, parentId: string, text: string, mimeType: string) {
    let id = await db.getDriveId(cacheKey);
    if (!id) { id = await this.createMeta(name, parentId, mimeType); await db.setDriveId(cacheKey, id); }
    await this.req(`${UPLOAD}/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': mimeType }, body: text });
  }

  /** Upload a local binary file once. Skips if already uploaded. */
  async putFileOnce(cacheKey: string, name: string, parentId: string, localUri: string, mimeType: string) {
    if (await db.getDriveId(cacheKey)) return false;
    const id = await this.createMeta(name, parentId, mimeType);
    const result = await new File(localUri).upload(`${UPLOAD}/files/${id}?uploadType=media`, {
      httpMethod: 'PATCH', headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': mimeType }, mimeType,
    } as any);
    if ((result as any).status && (result as any).status >= 300) throw new Error(`Upload failed ${(result as any).status}`);
    await db.setDriveId(cacheKey, id);
    return true;
  }

  async readText(fileId: string) {
    return (await this.req(`${API}/files/${fileId}?alt=media`)).text();
  }
}

export interface SyncResult { jobs: number; uploaded: number; transcripts: number }

export async function syncAll(onProgress?: (msg: string) => void): Promise<SyncResult> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not signed in to Google');
  const drive = new Drive(token);
  const rootId = await drive.folder('root', ROOT_NAME, null);
  const jobs = await db.listJobs();
  const result: SyncResult = { jobs: 0, uploaded: 0, transcripts: 0 };

  for (const j of jobs) {
    if (j.syncedAt && j.syncedAt >= j.updatedAt && !(await hasPendingTranscripts(j.id))) continue;
    onProgress?.(`Syncing ${j.clientName || 'job'}...`);
    const ex = await buildExport(j.id);
    const jobFolder = await drive.folder(`job:${j.id}`, jobFolderName(j), rootId);
    const photosFolder = await drive.folder(`job:${j.id}:photos`, 'photos', jobFolder);
    const audioFolder = await drive.folder(`job:${j.id}:audio`, 'audio', jobFolder);
    const transcriptsFolder = await drive.folder(`job:${j.id}:transcripts`, 'transcripts', jobFolder);

    for (const p of ex.photos) {
      if (await drive.putFileOnce(`photo:${p.id}`, photoFileName(p.id), photosFolder, p.uri, 'image/jpeg')) result.uploaded++;
    }
    for (const r of ex.recordings) {
      if (r.uri && (await drive.putFileOnce(`audio:${r.id}`, audioFileName(r.id), audioFolder, r.uri, 'audio/mp4'))) result.uploaded++;
      // The phone creates an empty transcripts/<id>.txt placeholder. The PC tool writes the
      // transcript into that same file, which keeps it visible to this app under the
      // narrow drive.file scope (the app can only read files it created).
      const tKey = `transcript:${r.id}`;
      if (!(await db.getDriveId(tKey))) {
        await drive.putText(tKey, transcriptFileName(r.id), transcriptsFolder, '', 'text/plain');
      } else if (r.transcriptStatus === 'pending_pc') {
        const text = (await drive.readText((await db.getDriveId(tKey))!)).trim();
        if (text) { await db.updateRecording(r.id, { transcript: text, transcriptStatus: 'transcribed' }); result.transcripts++; }
      }
    }
    // Rebuild after transcripts may have changed, then write the docs.
    const fresh = await buildExport(j.id);
    await drive.putText(`job:${j.id}:json`, 'job.json', jobFolder, JSON.stringify(fresh.json, null, 2), 'application/json');
    await drive.putText(`job:${j.id}:md`, 'SUMMARY.md', jobFolder, fresh.summaryMd, 'text/markdown');
    await db.db.runAsync('UPDATE jobs SET syncedAt = ? WHERE id = ?', new Date().toISOString(), j.id);
    result.jobs++;
  }
  return result;
}

async function hasPendingTranscripts(jobId: string) {
  const r = await db.db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM recordings WHERE jobId = ? AND transcriptStatus = 'pending_pc'", jobId);
  return (r?.n ?? 0) > 0;
}
