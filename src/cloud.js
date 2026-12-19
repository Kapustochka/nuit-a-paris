// cloud.js — the game's own backend (server/), if this copy of the game has one.
// With it: the progress is kept on the server and shared between devices, and passers-by can talk freely (talk.js).
// Without it (GitHub Pages, start.bat) the game works as before and keeps everything in the browser.
// The progress can also be moved by hand with a code: notebook → «Скопировать прогресс» / «Вставить прогресс».
import { mergeProgress, PROGRESS_KEY } from './progress-merge.js';

const SYNC_KEY = 'nuit-a-paris:cloud';      // { player, base }: what was last saved from this browser
const SAVE_EVERY = 10_000, WAIT = 3000;
export const cloud = { online: false, ai: false, player: null, saved: null };

async function api(path, { method = 'GET', data, signal, keepalive } = {}) {
  const res = await fetch(new URL(`api/${path}`, document.baseURI), { method, signal, keepalive, credentials: 'same-origin', cache: 'no-store',
    ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }) });
  const answer = await res.json().catch(() => null);
  if (res.status === 409 || res.ok) return { status: res.status, ...answer };
  if (res.status === 401) cloud.player = null;
  throw new Error(answer?.error || 'Сервер не отвечает. Попробуй позже.');
}
export const freeTalk = (data, signal) => api('talk', { method: 'POST', data, signal });

// ── Progress ─────────────────────────────────────────────────
function local() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (PROGRESS_KEY.test(key)) out[key] = localStorage.getItem(key); }
  return out;
}
const store = (data) => { for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value); };
const equal = (a, b) => Object.keys({ ...a, ...b }).every((key) => a[key] === b[key]);

let base = {}, server = { rev: 0, data: {} }, saving = null;
function remember(mine) {
  base = mine;
  localStorage.setItem(SYNC_KEY, JSON.stringify({ player: cloud.player, base }));
}

// Before the game reads the storage: bring the two copies together
async function pull(signal) {
  const saved = JSON.parse(localStorage.getItem(SYNC_KEY) || 'null');
  server = await api('progress', { signal });
  // Another player used this browser before: their progress is on the server already, start from a clean page
  if (saved?.player && saved.player !== cloud.player) { for (const key of Object.keys(local())) localStorage.removeItem(key); }
  const merged = mergeProgress(saved?.player === cloud.player ? saved.base : {}, local(), server.data);
  store(merged);
  if (equal(merged, server.data)) remember(merged);
  else { base = { ...server.data }; await push({}); }
}

// Only what changed here since the last save is added to the newest copy on the server, so two open devices
// do not erase each other's finds. The other device's finds appear here on the next visit.
async function push({ keepalive = false } = {}) {
  const mine = local();
  if (equal(mine, base)) return;
  for (let attempt = 0; attempt < 4; attempt++) {
    const data = mergeProgress(base, mine, server.data);
    const answer = await api('progress', { method: 'PUT', data: { rev: server.rev, data }, keepalive });
    if (answer.status === 409) { server = { rev: answer.rev, data: answer.data }; continue; }
    server = { rev: answer.rev, data };
    cloud.saved = new Date();
    remember(mine);
    return;
  }
}
const save = (options) => {
  if (!cloud.player || saving) return saving;
  saving = push(options).catch((error) => console.warn('Прогресс не сохранился на сервере:', error.message)).finally(() => { saving = null; });
  return saving;
};

// Never delays the start for long: without an answer in time the game simply goes on from the browser's copy
export async function connectCloud() {
  if (location.protocol === 'file:') return;
  const signal = AbortSignal.timeout(WAIT);
  try {
    const health = await api('health', { signal });
    if (health.app !== 'nuit-a-paris') return;
    Object.assign(cloud, { online: true, ai: health.ai === true, player: health.player });
    if (!cloud.player) return;
    await pull(signal);
    setInterval(save, SAVE_EVERY);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save({ keepalive: true }); });
  } catch (error) {
    // Logged in but the first exchange failed: do not save until the next visit, or the newer copy could be lost
    if (cloud.online) console.warn('Прогресс с сервера не загрузился:', error.message);
  }
}

// ── Moving the progress by hand (for example, from GitHub Pages) ──
const PREFIX = 'NUIT1.';
export function exportCode() {
  const bytes = new TextEncoder().encode(JSON.stringify(local()));
  let binary = ''; for (const b of bytes) binary += String.fromCharCode(b);
  return PREFIX + btoa(binary);
}
export function importCode(code) {
  const text = String(code).replace(/\s+/g, '');
  if (!text.startsWith(PREFIX)) throw new Error('Это не код прогресса.');
  let data;
  try { data = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.slice(PREFIX.length)), (c) => c.charCodeAt(0)))); } catch { throw new Error('Код скопирован не целиком.'); }
  const clean = {};
  for (const [key, value] of Object.entries(data || {})) {
    if (!PROGRESS_KEY.test(key) || typeof value !== 'string') continue;
    try { JSON.parse(value); clean[key] = value; } catch { /* skip a damaged part */ }
  }
  if (!Object.keys(clean).length) throw new Error('В коде нет прогресса.');
  store(mergeProgress({}, local(), clean));
}

// ── The panel under the notebook ─────────────────────────────
export function installCloudPanel(notebook) {
  const box = document.createElement('section');
  box.className = 'cloud';
  box.innerHTML = `
    <form class="cloud-login" hidden><label><span>Код игрока: прогресс на сервере и разговоры с ИИ</span>
      <input type="password" name="code" autocomplete="current-password" autocapitalize="off" spellcheck="false" maxlength="64" required></label>
      <button type="submit">Войти</button></form>
    <p class="cloud-player" hidden><span></span> <button type="button" data-out>Выйти</button></p>
    <div class="cloud-move"><button type="button" data-copy>Скопировать прогресс</button><button type="button" data-paste>Вставить прогресс</button></div>
    <form class="cloud-import" hidden><textarea name="code" rows="3" spellcheck="false" placeholder="NUIT1.…" required></textarea><button type="submit">Добавить</button></form>
    <p class="cloud-status" role="status"></p>`;
  notebook.append(box);
  const $ = (selector) => box.querySelector(selector);
  const login = $('.cloud-login'), player = $('.cloud-player'), bring = $('.cloud-import'), status = $('.cloud-status');
  const tell = (text) => { status.textContent = text; };
  login.hidden = !cloud.online || !!cloud.player;
  player.hidden = !cloud.player;
  player.firstElementChild.textContent = `Прогресс хранится на сервере · ${cloud.player}`;
  // Typing must not move the heroine or open the map
  for (const type of ['keydown', 'keyup']) box.addEventListener(type, (event) => { if (event.key !== 'Escape') event.stopPropagation(); });

  login.addEventListener('submit', async (event) => {
    event.preventDefault();
    tell('…');
    try { await api('login', { method: 'POST', data: { code: login.elements.code.value } }); location.reload(); } catch (error) { tell(error.message); }
  });
  $('[data-out]').addEventListener('click', async () => {
    await save();
    try { await api('logout', { method: 'POST', data: {} }); location.reload(); } catch (error) { tell(error.message); }
  });
  $('[data-copy]').addEventListener('click', async () => {
    const code = exportCode();
    try { await navigator.clipboard.writeText(code); tell('Скопировано. Вставь этот код в блокноте другой версии игры.'); } catch {
      bring.hidden = false; bring.elements.code.value = code; bring.elements.code.select(); tell('Скопируй код из поля.');
    }
  });
  $('[data-paste]').addEventListener('click', () => { bring.hidden = !bring.hidden; if (!bring.hidden) { bring.elements.code.value = ''; bring.elements.code.focus(); } });
  bring.addEventListener('submit', (event) => {
    event.preventDefault();
    try { importCode(bring.elements.code.value); location.reload(); } catch (error) { tell(error.message); }
  });
}
