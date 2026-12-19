// auth.mjs — player codes. PLAYER_CODES="maksym=abcd-efgh-...,guest=..." lives in .env on the server.
// The code is entered once; after that a signed HttpOnly cookie keeps the player logged in.
import crypto from 'node:crypto';
import { HttpError } from './errors.mjs';

const DAYS = 180, WINDOW = 15 * 60_000, MAX_FAILS = 10;
const clean = (code) => String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const digest = (text) => crypto.createHash('sha256').update(text).digest();

export function createAuth({ codes = '', secret = '', secure = true, now = Date.now }) {
  const players = new Map();
  for (const pair of codes.split(',')) {
    const at = pair.indexOf('=');
    if (at < 1) continue;
    const name = pair.slice(0, at).trim().toLowerCase(), code = clean(pair.slice(at + 1));
    if (!/^[a-z0-9_-]{1,24}$/.test(name)) throw new Error('PLAYER_CODES: a name may have only a-z, 0-9, _ and -');
    if (code.length < 12) throw new Error(`PLAYER_CODES: the code of "${name}" is too short (12+ letters and digits)`);
    players.set(name, code);
  }
  if (!players.size) throw new Error('PLAYER_CODES is not set');
  if (secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');

  // The code is part of the signature: after changing a code the old cookies stop working
  const sign = (name, until) => crypto.createHmac('sha256', secret).update(`${name}.${until}.${players.get(name)}`).digest('base64url');
  const fails = new Map();

  return {
    player(req) {
      const raw = /(?:^|;\s*)nuit=([^;]+)/.exec(req.headers.cookie || '')?.[1];
      const [name, until, mark] = (raw || '').split('.');
      if (!players.has(name) || !mark || !(Number(until) > now())) return null;
      const a = digest(mark), b = digest(sign(name, until));
      return crypto.timingSafeEqual(a, b) ? name : null;
    },
    login(req, code) {
      // Caddy appends the real address as the last item of X-Forwarded-For
      const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
      const recent = (fails.get(ip) || []).filter((t) => now() - t < WINDOW);
      if (recent.length >= MAX_FAILS) throw new HttpError(429, 'Слишком много попыток. Подожди 15 минут.');
      const tried = digest(clean(code));
      let found = null;
      for (const [name, right] of players) if (crypto.timingSafeEqual(tried, digest(right))) found = name;
      if (!found) {
        if (fails.size > 5000) fails.clear();
        fails.set(ip, [...recent, now()]);
        throw new HttpError(403, 'Код не подошёл.');
      }
      fails.delete(ip);
      return found;
    },
    cookie(name) {
      const flags = `Path=/api; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
      if (!name) return `nuit=; Max-Age=0; ${flags}`;
      const until = now() + DAYS * 86400_000;
      return `nuit=${name}.${until}.${sign(name, until)}; Max-Age=${DAYS * 86400}; ${flags}`;
    },
  };
}
