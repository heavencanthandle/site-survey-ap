# Site Survey (Android)

Phone app for general-contractor site surveys. Phase 1 collects everything needed to bid a job,
in a shape Claude can read and that a later quoting / SketchUp pipeline can use.

**Phone:** jobs (client + address) · job-type dropdown that loads a survey checklist ·
photos tagged to an area and question · tape measurements · conversation recording.
Works offline; syncs to Google Drive when you tap Sync.

**PC (Windows):** `pc-tool/sitesurvey.py` transcribes recordings locally with Whisper and loads
every job into `C:\SiteSurvey\survey.db` for Claude.

```
Phone (SQLite + files) --Sync--> Google Drive / SiteSurvey / <job>/
                                   job.json, SUMMARY.md, photos/, audio/, transcripts/
                                          |
                     Drive for Desktop    v
                  PC: sitesurvey.py all --> transcripts/*.txt (back to phone on next Sync)
                                        --> C:\SiteSurvey\survey.db  (Claude reads this)
```

- Setup and install: [docs/SETUP.md](docs/SETUP.md)
- Export format: [docs/DATA_FORMAT.md](docs/DATA_FORMAT.md)
- Roadmap: [docs/ROADMAP.md](docs/ROADMAP.md)

## Code map

| Path | What |
|---|---|
| `app/` | Screens (expo-router): job list, new job, job (Survey / Photos / Measure / Talk tabs), sync |
| `src/surveys/templates.ts` | Job types and their question checklists. Edit to change questions. |
| `src/db/` | Local SQLite schema and queries |
| `src/export/exportJob.ts` | Builds `job.json` + `SUMMARY.md` for a job |
| `src/sync/` | Google sign-in and Drive upload |
| `src/measure/ar.ts` | ARCore measuring plan (not built yet) |
| `pc-tool/` | Windows import + transcription script |
