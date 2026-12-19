// voice.mjs — French speech for what the characters say. Piper (server/tts) speaks each phrase once,
// after that the MP3 comes from the cache on disk. Only texts prepared by this server get a voice:
// there is no public "say anything" address.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeFile } from './files.mjs';
import { HttpError } from './errors.mjs';

const VERSION = 1;                        // raise to rebuild every clip after changing the voices

export function createVoice({ dir, ttsUrl = '', maxMb = 300 }) {
  fs.mkdirSync(dir, { recursive: true });
  const fileOf = (id) => path.join(dir, id + '.mp3');
  const pending = new Map();
  let written = 0;

  async function synthesize(id, text, voice) {
    const res = await fetch(ttsUrl + '/say', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }), signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`TTS answered ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer());
    if (data.length < 200) throw new Error('TTS returned an empty clip');
    writeFile(fileOf(id), data);
    if (++written % 50 === 0) prune();
    return data;
  }

  // Keep the folder under maxMb: the clips not heard for the longest time go first
  function prune() {
    const clips = fs.readdirSync(dir).filter((name) => name.endsWith('.mp3')).map((name) => {
      const { size, mtimeMs } = fs.statSync(path.join(dir, name)); return { name, size, mtimeMs };
    }).sort((a, b) => a.mtimeMs - b.mtimeMs);
    let total = clips.reduce((sum, clip) => sum + clip.size, 0);
    for (const clip of clips) {
      if (total <= maxMb * 1e6) break;
      fs.rmSync(path.join(dir, clip.name), { force: true });
      total -= clip.size;
    }
  }
  prune();

  return {
    ready: !!ttsUrl,
    prune,
    // Returns the address of the clip at once; the speech is prepared in the background
    prepare(text, woman) {
      const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 400);
      if (!ttsUrl || !clean) return null;
      const voice = woman ? 'f' : 'm';
      const id = crypto.createHash('sha256').update(`${VERSION}|${voice}|${clean}`).digest('hex').slice(0, 32);
      if (!pending.has(id) && !fs.existsSync(fileOf(id))) {
        const job = synthesize(id, clean, voice).finally(() => pending.delete(id));
        job.catch((error) => console.error('voice:', error.message));
        pending.set(id, job);
      }
      return `api/voice/${id}.mp3`;
    },
    async read(id) {
      if (pending.has(id)) { try { return await pending.get(id); } catch { throw new HttpError(502, 'Озвучка не получилась.'); } }
      try {
        const data = fs.readFileSync(fileOf(id));
        const now = new Date(); fs.utimesSync(fileOf(id), now, now);
        return data;
      } catch { throw new HttpError(404, 'Нет такой озвучки.'); }
    },
  };
}
