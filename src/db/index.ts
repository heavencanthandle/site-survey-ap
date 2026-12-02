import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import type { Answer, Area, Job, Measurement, Photo, Recording } from '../types';

export const db = SQLite.openDatabaseSync('survey.db');

const SCHEMA_VERSION = 1;

export async function migrate() {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL,
        clientName TEXT NOT NULL DEFAULT '', clientPhone TEXT NOT NULL DEFAULT '', clientEmail TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL DEFAULT '', lat REAL, lng REAL,
        jobType TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'survey', notes TEXT NOT NULL DEFAULT '',
        syncedAt TEXT
      );
      CREATE TABLE IF NOT EXISTS areas (
        id TEXT PRIMARY KEY, jobId TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        name TEXT NOT NULL, notes TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS answers (
        jobId TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE, questionId TEXT NOT NULL,
        value TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', updatedAt TEXT NOT NULL,
        PRIMARY KEY (jobId, questionId)
      );
      CREATE TABLE IF NOT EXISTS photos (
        id TEXT PRIMARY KEY, jobId TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        areaId TEXT, questionId TEXT, uri TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '',
        takenAt TEXT NOT NULL, lat REAL, lng REAL
      );
      CREATE TABLE IF NOT EXISTS measurements (
        id TEXT PRIMARY KEY, jobId TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        areaId TEXT, questionId TEXT, label TEXT NOT NULL, kind TEXT NOT NULL, valueIn REAL NOT NULL,
        method TEXT NOT NULL, confidence REAL, photoId TEXT, notes TEXT NOT NULL DEFAULT '', createdAt TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS recordings (
        id TEXT PRIMARY KEY, jobId TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        uri TEXT, durationMs INTEGER NOT NULL, recordedAt TEXT NOT NULL, title TEXT NOT NULL DEFAULT '',
        transcript TEXT NOT NULL DEFAULT '', transcriptStatus TEXT NOT NULL DEFAULT 'pending_pc'
      );
      -- Maps a local file / generated doc to its Google Drive file id so sync only uploads what changed.
      CREATE TABLE IF NOT EXISTS drive_files (
        key TEXT PRIMARY KEY, driveId TEXT NOT NULL, uploadedAt TEXT NOT NULL
      );
      PRAGMA user_version = ${SCHEMA_VERSION};
    `);
  }
}

export const newId = () => Crypto.randomUUID();
export const now = () => new Date().toISOString();

const touch = (jobId: string) =>
  db.runAsync('UPDATE jobs SET updatedAt = ? WHERE id = ?', now(), jobId);

// ---------- Jobs ----------
export const listJobs = () => db.getAllAsync<Job>('SELECT * FROM jobs ORDER BY updatedAt DESC');
export const getJob = (id: string) => db.getFirstAsync<Job>('SELECT * FROM jobs WHERE id = ?', id);

export async function createJob(j: Omit<Job, 'id' | 'createdAt' | 'updatedAt' | 'syncedAt' | 'status'>) {
  const id = newId();
  const t = now();
  await db.runAsync(
    `INSERT INTO jobs (id, createdAt, updatedAt, clientName, clientPhone, clientEmail, address, lat, lng, jobType, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, t, t, j.clientName, j.clientPhone, j.clientEmail, j.address, j.lat, j.lng, j.jobType, j.notes,
  );
  return id;
}

export async function updateJob(id: string, patch: Partial<Job>) {
  const keys = Object.keys(patch).filter((k) => k !== 'id') as (keyof Job)[];
  if (!keys.length) return;
  const sets = keys.map((k) => `${k} = ?`).join(', ');
  await db.runAsync(`UPDATE jobs SET ${sets}, updatedAt = ? WHERE id = ?`,
    ...keys.map((k) => patch[k] as any), now(), id);
}

export const deleteJob = (id: string) => db.runAsync('DELETE FROM jobs WHERE id = ?', id);

// ---------- Areas ----------
export const listAreas = (jobId: string) =>
  db.getAllAsync<Area>('SELECT * FROM areas WHERE jobId = ? ORDER BY rowid', jobId);
export async function addArea(jobId: string, name: string) {
  await db.runAsync('INSERT INTO areas (id, jobId, name) VALUES (?, ?, ?)', newId(), jobId, name);
  await touch(jobId);
}

// ---------- Answers ----------
export const listAnswers = (jobId: string) =>
  db.getAllAsync<Answer>('SELECT * FROM answers WHERE jobId = ?', jobId);
export async function saveAnswer(jobId: string, questionId: string, value: string, note = '') {
  await db.runAsync(
    `INSERT INTO answers (jobId, questionId, value, note, updatedAt) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(jobId, questionId) DO UPDATE SET value = excluded.value, note = excluded.note, updatedAt = excluded.updatedAt`,
    jobId, questionId, value, note, now(),
  );
  await touch(jobId);
}

// ---------- Photos ----------
export const listPhotos = (jobId: string) =>
  db.getAllAsync<Photo>('SELECT * FROM photos WHERE jobId = ? ORDER BY takenAt', jobId);
export async function addPhoto(p: Omit<Photo, 'id'> & { id?: string }) {
  const id = p.id ?? newId();
  await db.runAsync(
    'INSERT INTO photos (id, jobId, areaId, questionId, uri, caption, takenAt, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id, p.jobId, p.areaId, p.questionId, p.uri, p.caption, p.takenAt, p.lat, p.lng,
  );
  await touch(p.jobId);
  return id;
}

// ---------- Measurements ----------
export const listMeasurements = (jobId: string) =>
  db.getAllAsync<Measurement>('SELECT * FROM measurements WHERE jobId = ? ORDER BY createdAt', jobId);
export async function addMeasurement(m: Omit<Measurement, 'id' | 'createdAt'>) {
  await db.runAsync(
    `INSERT INTO measurements (id, jobId, areaId, questionId, label, kind, valueIn, method, confidence, photoId, notes, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    newId(), m.jobId, m.areaId, m.questionId, m.label, m.kind, m.valueIn, m.method, m.confidence, m.photoId, m.notes, now(),
  );
  await touch(m.jobId);
}
export async function deleteMeasurement(id: string, jobId: string) {
  await db.runAsync('DELETE FROM measurements WHERE id = ?', id);
  await touch(jobId);
}

// ---------- Recordings ----------
export const listRecordings = (jobId: string) =>
  db.getAllAsync<Recording>('SELECT * FROM recordings WHERE jobId = ? ORDER BY recordedAt', jobId);
export const getRecording = (id: string) =>
  db.getFirstAsync<Recording>('SELECT * FROM recordings WHERE id = ?', id);
export async function addRecording(r: Omit<Recording, 'transcript' | 'transcriptStatus'>) {
  await db.runAsync(
    'INSERT INTO recordings (id, jobId, uri, durationMs, recordedAt, title) VALUES (?, ?, ?, ?, ?, ?)',
    r.id, r.jobId, r.uri, r.durationMs, r.recordedAt, r.title,
  );
  await touch(r.jobId);
}
export async function updateRecording(id: string, patch: Partial<Recording>) {
  const keys = Object.keys(patch).filter((k) => k !== 'id') as (keyof Recording)[];
  if (!keys.length) return;
  await db.runAsync(`UPDATE recordings SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`,
    ...keys.map((k) => patch[k] as any), id);
}

// ---------- Drive id map ----------
export const getDriveId = async (key: string) =>
  (await db.getFirstAsync<{ driveId: string }>('SELECT driveId FROM drive_files WHERE key = ?', key))?.driveId ?? null;
export const setDriveId = (key: string, driveId: string) =>
  db.runAsync('INSERT OR REPLACE INTO drive_files (key, driveId, uploadedAt) VALUES (?, ?, ?)', key, driveId, now());
