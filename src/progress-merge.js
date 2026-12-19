// progress-merge.js — joins the progress of two devices without losing anything.
// base: what this device and the server last agreed on; mine: this device now; theirs: the server now.
// All three look like the browser storage: { key: JSON text }.
export const PROGRESS_KEY = /^nuit-a-paris:(london:)?(words|review|stars|talks-done|places|evening):v\d{1,3}$/;

const parse = (text) => { try { return text === undefined ? undefined : JSON.parse(text); } catch { return undefined; } };
const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// Found words, places, opened stars, finished talks: things are only ever added
const union = (mine, theirs) => [...new Set([...theirs, ...mine])];

// Review schedule, word by word: take the side that changed; if both did, the later answer
function reviews(base, mine, theirs) {
  const out = {};
  for (const word of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const [b, m, t] = [base, mine, theirs].map((side) => JSON.stringify(side[word]));
    out[word] = t === undefined ? mine[word] : m === undefined || m === t || m === b ? theirs[word]
      : t === b ? mine[word] : (mine[word]?.due || 0) >= (theirs[word]?.due || 0) ? mine[word] : theirs[word];
  }
  return out;
}

// Tasks of one evening: the newer evening wins; on the same evening nothing done is forgotten
function evenings(mine, theirs) {
  if (mine.key !== theirs.key) return String(mine.key) > String(theirs.key) ? mine : theirs;
  const done = { ...theirs.done };
  for (const [id, count] of Object.entries(mine.done || {})) done[id] = Math.max(done[id] || 0, count);
  return { ...theirs, done, bravo: !!(mine.bravo || theirs.bravo) };
}

export function mergeProgress(base = {}, mine = {}, theirs = {}) {
  const out = {};
  for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    if (!PROGRESS_KEY.test(key)) continue;
    const m = parse(mine[key]), t = parse(theirs[key]), b = parse(base[key]);
    if (m === undefined || m === null) { if (t !== undefined) out[key] = theirs[key]; continue; }
    if (t === undefined || t === null || mine[key] === theirs[key]) { out[key] = mine[key]; continue; }
    if (Array.isArray(m) && Array.isArray(t)) out[key] = JSON.stringify(union(m, t));
    else if (isMap(m) && isMap(t)) out[key] = JSON.stringify(key.includes(':evening:') ? evenings(m, t) : reviews(isMap(b) ? b : {}, m, t));
    else out[key] = theirs[key];
  }
  return out;
}
