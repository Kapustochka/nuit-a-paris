// progress.mjs — one JSON file per player. The browser sends the whole progress with the revision it is based on;
// if another device saved in between, the answer is 409 with the newer copy and the browser merges the two.
import { readJson, writeFile } from './files.mjs';
import { PROGRESS_KEY } from './progress-keys.mjs';
import { HttpError } from './errors.mjs';

const MAX_BYTES = 500_000;

export function createProgress(dataDir) {
  const fileOf = (player) => `${dataDir}/progress/${player}.json`;
  const read = (player) => {
    const { rev = 0, savedAt = null, data = {} } = readJson(fileOf(player), {});
    return { rev, savedAt, data };
  };
  function write(player, { rev, data }) {
    if (!Number.isInteger(rev) || !data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'Неверный формат прогресса.');
    let size = 0;
    for (const [key, value] of Object.entries(data)) {
      if (!PROGRESS_KEY.test(key) || typeof value !== 'string') throw new HttpError(400, 'Неверный формат прогресса.');
      try { JSON.parse(value); } catch { throw new HttpError(400, 'Неверный формат прогресса.'); }
      size += key.length + value.length;
    }
    if (size > MAX_BYTES) throw new HttpError(413, 'Слишком большой прогресс.');
    const current = read(player);
    if (current.rev !== rev) return { status: 409, ...current };
    const next = { rev: rev + 1, savedAt: new Date().toISOString(), data };
    if (current.rev) writeFile(fileOf(player) + '.previous', JSON.stringify(current));
    writeFile(fileOf(player), JSON.stringify(next));
    return { status: 200, rev: next.rev, savedAt: next.savedAt };
  }
  return { read, write };
}
