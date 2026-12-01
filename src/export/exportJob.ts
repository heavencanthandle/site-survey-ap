// Builds the per-job export that Claude (and later the quoting / SketchUp pipeline) reads.
// Format is documented in docs/DATA_FORMAT.md. Bump EXPORT_VERSION on breaking changes.
import * as db from '../db';
import { allQuestions, jobTypeByKey, sectionsFor } from '../surveys/templates';
import { formatArea, formatLength } from '../units';
import type { Measurement } from '../types';

export const EXPORT_VERSION = 1;

export const photoFileName = (id: string) => `${id}.jpg`;
export const audioFileName = (id: string) => `${id}.m4a`;
export const transcriptFileName = (id: string) => `${id}.txt`;

export async function buildExport(jobId: string) {
  const job = await db.getJob(jobId);
  if (!job) throw new Error('Job not found');
  const [areas, answers, photos, measurements, recordings] = await Promise.all([
    db.listAreas(jobId), db.listAnswers(jobId), db.listPhotos(jobId), db.listMeasurements(jobId), db.listRecordings(jobId),
  ]);
  const questions = allQuestions(job.jobType);
  const qText = (id: string | null) => questions.find((x) => x.id === id)?.text ?? null;
  const areaName = (id: string | null) => areas.find((a) => a.id === id)?.name ?? null;

  const json = {
    exportVersion: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    job: { ...job, jobTypeLabel: jobTypeByKey(job.jobType).label },
    areas,
    survey: sectionsFor(job.jobType).map((s) => ({
      section: s.title,
      questions: s.questions.map((qq) => {
        const a = answers.find((x) => x.questionId === qq.id);
        return {
          id: qq.id, text: qq.text, type: qq.type,
          answer: a ? decode(a.value) : null, note: a?.note || null,
          photoIds: photos.filter((p) => p.questionId === qq.id).map((p) => p.id),
          measurementIds: measurements.filter((m) => m.questionId === qq.id).map((m) => m.id),
        };
      }),
    })),
    photos: photos.map((p) => ({ ...p, uri: undefined, file: `photos/${photoFileName(p.id)}`, area: areaName(p.areaId), question: qText(p.questionId) })),
    measurements: measurements.map((m) => ({ ...m, area: areaName(m.areaId), display: displayMeasure(m) })),
    recordings: recordings.map((r) => ({
      ...r, uri: undefined,
      audioFile: r.uri ? `audio/${audioFileName(r.id)}` : null,
      transcriptFile: `transcripts/${transcriptFileName(r.id)}`,
    })),
  };

  // Human / Claude friendly summary.
  const L: string[] = [];
  L.push(`# ${job.clientName || 'Unnamed client'} - ${jobTypeByKey(job.jobType).label}`);
  L.push('');
  L.push(`- **Address:** ${job.address || '-'}`);
  L.push(`- **Phone:** ${job.clientPhone || '-'}  **Email:** ${job.clientEmail || '-'}`);
  L.push(`- **Status:** ${job.status}  **Created:** ${job.createdAt.slice(0, 10)}  **Updated:** ${job.updatedAt.slice(0, 10)}`);
  if (job.notes) L.push('', '## Notes', job.notes);
  if (areas.length) L.push('', '## Areas', ...areas.map((a) => `- ${a.name}${a.notes ? `: ${a.notes}` : ''}`));
  for (const s of json.survey) {
    const answered = s.questions.filter((x) => x.answer !== null || x.photoIds.length || x.measurementIds.length);
    if (!answered.length) continue;
    L.push('', `## ${s.section}`);
    for (const x of answered) {
      const ans = Array.isArray(x.answer) ? x.answer.join(', ') : x.answer ?? '';
      const extras = [x.photoIds.length ? `${x.photoIds.length} photo(s)` : '', x.measurementIds.length ? `${x.measurementIds.length} measurement(s)` : ''].filter(Boolean).join(', ');
      L.push(`- **${x.text}** ${ans}${x.note ? ` (${x.note})` : ''}${extras ? ` _[${extras}]_` : ''}`);
    }
  }
  if (measurements.length) {
    L.push('', '## Measurements', '', '| Area | Label | Kind | Value | Method |', '|---|---|---|---|---|');
    for (const m of measurements) L.push(`| ${areaName(m.areaId) ?? ''} | ${m.label} | ${m.kind} | ${displayMeasure(m)} | ${m.method} |`);
  }
  if (photos.length) {
    L.push('', '## Photos');
    for (const p of photos) L.push(`- photos/${photoFileName(p.id)}: ${[areaName(p.areaId), qText(p.questionId), p.caption].filter(Boolean).join(' / ') || 'untagged'}`);
  }
  if (recordings.length) {
    L.push('', '## Conversations');
    for (const r of recordings) {
      L.push('', `### ${r.title || 'Recording'} (${r.recordedAt.slice(0, 16).replace('T', ' ')}, ${Math.round(r.durationMs / 60000)} min)`);
      L.push(r.transcript ? r.transcript : `_Transcript pending (PC). Audio: audio/${audioFileName(r.id)}_`);
    }
  }
  return { job, json, summaryMd: L.join('\n') + '\n', photos, recordings };
}

const decode = (v: string) => {
  try { const p = JSON.parse(v); return Array.isArray(p) ? p : v; } catch { return v; }
};

export const displayMeasure = (m: Measurement) => (m.kind === 'area' ? formatArea(m.valueIn) : formatLength(m.valueIn));

/** Folder name on Drive / PC, e.g. "2026-12-01 Smith - Kitchen remodel [a1b2c3d4]". Id suffix keeps it unique and stable. */
export function jobFolderName(job: { id: string; createdAt: string; clientName: string; jobType: string }) {
  const safe = (job.clientName || 'Client').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 40);
  return `${job.createdAt.slice(0, 10)} ${safe} - ${jobTypeByKey(job.jobType).label} [${job.id.slice(0, 8)}]`;
}
