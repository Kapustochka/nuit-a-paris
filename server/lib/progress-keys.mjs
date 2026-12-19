// The browser storage keys that make up the progress. Settings of one device (sound, rain...) are not included.
// Keep in step with PROGRESS_KEY in src/progress-merge.js (tests/server.test.mjs compares them).
export const PROGRESS_KEY = /^nuit-a-paris:(london:)?(words|review|stars|talks-done|places|evening):v\d{1,3}$/;
