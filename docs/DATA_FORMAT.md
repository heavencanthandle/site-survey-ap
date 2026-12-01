# Export format (v1)

One folder per job in Drive `SiteSurvey/`:
`<YYYY-MM-DD> <Client> - <Job type> [<first 8 of job id>]/`

| File | Written by | Notes |
|---|---|---|
| `job.json` | phone, every sync | Full structured data (below) |
| `SUMMARY.md` | phone, every sync | Readable summary for people and Claude |
| `photos/<photoId>.jpg` | phone, once | |
| `audio/<recordingId>.m4a` | phone, once | Deleted on phone after transcript confirmed; Drive copy stays |
| `transcripts/<recordingId>.txt` | phone creates empty, PC fills | `[mm:ss] text` per line |

## job.json

```jsonc
{
  "exportVersion": 1,
  "exportedAt": "ISO time",
  "job": { "id", "clientName", "clientPhone", "clientEmail", "address", "lat", "lng",
           "jobType", "jobTypeLabel", "status", "notes", "createdAt", "updatedAt" },
  "areas": [{ "id", "name", "notes" }],            // rooms / zones
  "survey": [{ "section", "questions": [{ "id", "text", "type",
              "answer",          // string, string[] (multi) or null
              "note", "photoIds": [], "measurementIds": [] }] }],
  "photos": [{ "id", "file", "areaId", "area", "questionId", "question", "caption", "takenAt", "lat", "lng" }],
  "measurements": [{ "id", "areaId", "area", "questionId", "label",
                     "kind",        // length | width | height | depth | area | other
                     "valueIn",     // decimal inches (square inches for area)
                     "display",     // e.g. 12' 6 1/2"
                     "method",      // tape | arcore | photo_estimate
                     "confidence", "photoId", "notes", "createdAt" }],
  "recordings": [{ "id", "title", "recordedAt", "durationMs", "audioFile", "transcriptFile",
                   "transcript", "transcriptStatus" }]   // pending_pc | transcribed | confirmed
}
```

Question ids (e.g. `k.layout`, `r.pitch`) are stable keys from `src/surveys/templates.ts`.
Later pipelines (quote, SketchUp) should key off ids and `valueIn`, not display text.
