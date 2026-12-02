// ARCore measuring: planned, not built yet.
//
// The Pixel 9a has no LiDAR, but ARCore's Depth API and plane hit-testing work on it.
// Plan: a small custom Expo native module (Kotlin) that opens an ARCore session,
// lets the user tap two points, and returns the distance + a confidence score + a
// snapshot photo. Results save as Measurement { method: 'arcore', confidence }.
// Expected accuracy: roughly +/- 1-2% at room scale, so tape stays the source of truth
// for anything that drives a quote.
//
// Stretch: photo-based estimation (method: 'photo_estimate') from a reference object of
// known size in the frame.
export const arMeasureAvailable = false;
