// app.mjs — the small backend of Nuit à Paris: AI characters, saved progress, voice cache.
// Plain Node.js, no npm dependencies. The static game is served by the reverse proxy; only /api/ comes here.
// Every secret comes from environment variables (the .env file on the server), never from this repository.
import http from 'node:http';
import { createAuth } from './lib/auth.mjs';
import { createProgress } from './lib/progress.mjs';
import { createVoice } from './lib/voice.mjs';
import { createTalk } from './lib/talk.mjs';
import { HttpError } from './lib/errors.mjs';

export function createApp(env = process.env) {
  const dataDir = env.DATA_DIR || './data';
  const auth = createAuth({ codes: env.PLAYER_CODES, secret: env.SESSION_SECRET, secure: env.INSECURE_COOKIE !== '1' });
  const progress = createProgress(dataDir);
  const voice = createVoice({ dir: dataDir + '/voice', ttsUrl: env.TTS_URL, maxMb: Number(env.VOICE_CACHE_MB || 300) });
  const talk = createTalk({ env, dataDir, voice });

  async function route(req, res) {
    const { pathname } = new URL(req.url, 'http://localhost');
    const is = (method, path) => req.method === method && pathname === path;
    const player = auth.player(req);

    if (is('GET', '/api/health')) return json(res, 200, { app: 'nuit-a-paris', ai: talk.ready, voice: voice.ready, player, version: env.APP_VERSION || '' });
    if (is('POST', '/api/login')) {
      const { code } = await body(req, 2_000);
      const name = auth.login(req, code);
      res.setHeader('Set-Cookie', auth.cookie(name));
      return json(res, 200, { player: name });
    }
    if (is('POST', '/api/logout')) { res.setHeader('Set-Cookie', auth.cookie(null)); return json(res, 200, { player: null }); }

    if (!player) throw new HttpError(401, 'Сначала введи код игрока.');
    if (is('GET', '/api/progress')) return json(res, 200, progress.read(player));
    if (is('PUT', '/api/progress')) {
      const { status, ...answer } = progress.write(player, await body(req, 600_000));
      return json(res, status, answer);
    }
    if (is('POST', '/api/talk')) return json(res, 200, await talk.reply(player, await body(req, 20_000)));
    const clip = pathname.match(/^\/api\/voice\/([a-f0-9]{32})\.mp3$/);
    if (clip && (req.method === 'GET' || req.method === 'HEAD')) return sendAudio(req, res, await voice.read(clip[1]));
    throw new HttpError(404, 'Нет такого адреса.');
  }

  return http.createServer(async (req, res) => {
    try { await route(req, res); } catch (error) {
      const known = error instanceof HttpError;
      if (!known) console.error(new Date().toISOString(), req.method, req.url.split('?')[0], error.message);
      if (!res.headersSent) json(res, known ? error.status : 500, { error: known ? error.message : 'Ошибка на сервере.' });
      else res.end();
    }
  });
}

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(data));
}

// Only JSON bodies: a form on another site cannot send them, so together with SameSite cookies this stops CSRF
function body(req, limit) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw new HttpError(415, 'Нужен JSON.');
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) { reject(new HttpError(413, 'Слишком большой запрос.')); req.removeAllListeners('data'); req.resume(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
        resolve(value);
      } catch { reject(new HttpError(400, 'Неверный JSON.')); }
    });
    req.on('error', reject);
  });
}

// Safari plays audio only from servers that answer Range requests
function sendAudio(req, res, data) {
  const headers = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let part = data, status = 200;
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, data.length - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    if (start > end || start >= data.length) { res.writeHead(416, { 'Content-Range': `bytes */${data.length}` }); res.end(); return; }
    headers['Content-Range'] = `bytes ${start}-${end}/${data.length}`;
    part = data.subarray(start, end + 1); status = 206;
  }
  headers['Content-Length'] = part.length;
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : part);
}

if (import.meta.main ?? process.argv[1]?.endsWith('app.mjs')) {
  const port = Number(process.env.PORT || 3010), host = process.env.HOST || '127.0.0.1';
  const server = createApp();
  server.listen(port, host, () => console.log(`Nuit à Paris backend: http://${host}:${port}`));
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
}
