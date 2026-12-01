// Core data model. Built so later quoting and SketchUp steps can use it:
// every photo and measurement can be tied to an Area (room/zone) and a survey question.

export type JobStatus = 'survey' | 'quoting' | 'bid_sent' | 'won' | 'lost';

export interface Job {
  id: string;
  createdAt: string; // ISO 8601
  updatedAt: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  address: string;
  lat: number | null;
  lng: number | null;
  jobType: string; // key from JOB_TYPES
  status: JobStatus;
  notes: string;
  syncedAt: string | null;
}

/** A room or zone of the site, e.g. "Kitchen", "Back deck", "North roof plane". */
export interface Area {
  id: string;
  jobId: string;
  name: string;
  notes: string;
}

export interface Answer {
  jobId: string;
  questionId: string;
  value: string; // multi-select answers are stored as JSON arrays
  note: string;
  updatedAt: string;
}

export interface Photo {
  id: string;
  jobId: string;
  areaId: string | null;
  questionId: string | null;
  uri: string; // file in app storage
  caption: string;
  takenAt: string;
  lat: number | null;
  lng: number | null;
}

export type MeasureMethod = 'tape' | 'arcore' | 'photo_estimate';
export type MeasureKind = 'length' | 'width' | 'height' | 'depth' | 'area' | 'other';

export interface Measurement {
  id: string;
  jobId: string;
  areaId: string | null;
  questionId: string | null;
  label: string; // e.g. "North wall", "Window W1 width"
  kind: MeasureKind;
  valueIn: number; // canonical unit: decimal inches (square inches when kind = area)
  method: MeasureMethod;
  confidence: number | null; // 0-1 for AR / photo estimates
  photoId: string | null;
  notes: string;
  createdAt: string;
}

/**
 * Transcription happens on the Windows PC after the audio syncs.
 * pending_pc: waiting for the PC  ->  transcribed: text came back  ->  confirmed: user OK'd it (audio may be deleted)
 */
export type TranscriptStatus = 'pending_pc' | 'transcribed' | 'confirmed';

export interface Recording {
  id: string;
  jobId: string;
  uri: string | null; // null once audio is deleted after the transcript is confirmed
  durationMs: number;
  recordedAt: string;
  title: string;
  transcript: string;
  transcriptStatus: TranscriptStatus;
}
