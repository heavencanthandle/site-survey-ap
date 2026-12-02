# Roadmap

**Phase 1 (this):** survey data collection, Drive sync, PC transcription + database.

Next, roughly in order:
1. ARCore tap-to-measure (custom Expo module; Pixel 9a supports ARCore Depth). See `src/measure/ar.ts`.
2. Photo annotations (draw / label dimensions on a photo).
3. Phone-call recordings: import audio files from the Pixel call recorder into a job.
4. Quoting: Claude drafts line items from `job.json` + a price book.
5. SketchUp: generate a model from areas + measurements (SketchUp Ruby API script on the PC).
6. Photo-based measurement estimate (reference object of known size).
