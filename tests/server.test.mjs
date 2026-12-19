// Backend tests: node --test tests/server.test.mjs. OpenRouter and the speech service are faked, nothing costs money.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.mjs';
import { createAuth } from '../server/lib/auth.mjs';
import { createVoice } from '../server/lib/voice.mjs';
import { weekKey } from '../server/lib/talk.mjs';
import { PROGRESS_KEY } from '../server/lib/progress-keys.mjs';
import { PROGRESS_KEY as CLIENT_KEY } from '../src/progress-merge.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nuit-'));
const good = { fix: { ok: false, fr: 'Je suis contente.', ru: 'Героиня — женщина.' }, fr: 'Bonsoir ! Ça va ?', ru: 'Добрый вечер! Как дела?' };
const ai = { calls: [], answer: good, status: 200, cost: 0.0001 }, tts = { calls: [], ok: true };
let app, fakeAi, fakeTts, url, cookie;

const listen = (server) => new Promise((done) => server.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${server.address().port}`)));
const fake = (handler) => http.createServer((req, res) => { let raw = ''; req.on('data', (c) => { raw += c; }); req.on('end', () => handler(req, res, JSON.parse(raw || '{}'))); });
const call = (where, { method = 'GET', data, headers = {}, auth = true } = {}) => fetch(url + where, { method,
  headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(auth && cookie ? { Cookie: cookie } : {}), ...headers }, body: data && JSON.stringify(data) });
const usageFile = path.join(dir, 'usage.json');

before(async () => {
  fakeAi = fake((req, res, body) => {
    ai.calls.push({ key: req.headers.authorization, body });
    res.writeHead(ai.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(ai.status === 200
      ? { model: 'fake', choices: [{ message: { content: typeof ai.answer === 'string' ? ai.answer : JSON.stringify(ai.answer) } }], usage: { cost: ai.cost } }
      : { error: { code: ai.status, message: 'no' } }));
  });
  fakeTts = fake((req, res, body) => { tts.calls.push(body); res.writeHead(tts.ok ? 200 : 500); res.end(tts.ok ? Buffer.alloc(1000, 7) : ''); });
  app = createApp({ DATA_DIR: dir, PLAYER_CODES: 'maksym=abcd-efgh-2345,guest=zzzz-yyyy-9999', SESSION_SECRET: 's'.repeat(40), OPENROUTER_API_KEY: 'sk-test-secret',
    OPENROUTER_BASE: await listen(fakeAi), TTS_URL: await listen(fakeTts), DAY_MESSAGES: '50', GAME_WEEK_USD: '1' });
  url = await listen(app);
});
after(() => { for (const server of [app, fakeAi, fakeTts]) { server.closeAllConnections(); server.close(); } fs.rmSync(dir, { recursive: true, force: true }); });

test('without a code only the health check answers, and it shows no secrets', async () => {
  const health = await (await call('/api/health')).json();
  assert.deepEqual(health, { app: 'nuit-a-paris', ai: true, voice: true, player: null, version: '' });
  assert.equal((await call('/api/progress')).status, 401);
  assert.equal((await call('/api/talk', { method: 'POST', data: { text: 'Bonjour' } })).status, 401);
  assert.equal((await call(`/api/voice/${'a'.repeat(32)}.mp3`)).status, 401);
  assert.equal(ai.calls.length, 0);
});

test('login: a wrong code is refused, the right one gives a protected cookie, a forged cookie does not work', async () => {
  assert.equal((await call('/api/login', { method: 'POST', data: { code: 'nope' } })).status, 403);
  const res = await call('/api/login', { method: 'POST', data: { code: ' ABCD efgh 2345 ' } });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { player: 'maksym' });
  const set = res.headers.get('set-cookie');
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict']) assert.ok(set.includes(flag), flag);
  cookie = set.split(';')[0];
  assert.equal((await (await call('/api/health')).json()).player, 'maksym');
  for (const forged of [cookie.replace('maksym', 'guest'), cookie.slice(0, -3) + 'abc', 'nuit=maksym.9999999999999.', 'nuit=x'])
    assert.equal((await call('/api/progress', { headers: { Cookie: forged }, auth: false })).status, 401, forged);
});

test('login: ten wrong codes close the door for a while', () => {
  let time = 1e12;
  const auth = createAuth({ codes: 'a=abcdefgh2345', secret: 'x'.repeat(32), now: () => time });
  const req = { headers: { 'x-forwarded-for': '6.6.6.6, 1.2.3.4' }, socket: {} };
  for (let i = 0; i < 10; i++) assert.throws(() => auth.login(req, 'bad'), { status: 403 });
  assert.throws(() => auth.login(req, 'abcdefgh2345'), { status: 429 });
  time += 16 * 60_000;
  assert.equal(auth.login(req, 'abcdefgh2345'), 'a');
});

test('login settings: weak codes and secrets stop the server', () => {
  assert.throws(() => createAuth({ codes: '', secret: 'x'.repeat(32) }));
  assert.throws(() => createAuth({ codes: 'a=123', secret: 'x'.repeat(32) }));
  assert.throws(() => createAuth({ codes: 'a=abcdefgh2345', secret: 'short' }));
});

test('progress: saved per player, an old revision gets 409 with the newer copy', async () => {
  assert.deepEqual(await (await call('/api/progress')).json(), { rev: 0, savedAt: null, data: {} });
  const data = { 'nuit-a-paris:words:v1': '["window"]' };
  assert.equal((await (await call('/api/progress', { method: 'PUT', data: { rev: 0, data } })).json()).rev, 1);
  const late = await call('/api/progress', { method: 'PUT', data: { rev: 0, data: {} } });
  assert.equal(late.status, 409);
  assert.deepEqual((await late.json()).data, data);
  const guest = (await call('/api/login', { method: 'POST', data: { code: 'zzzzyyyy9999' } })).headers.get('set-cookie').split(';')[0];
  assert.equal((await (await call('/api/progress', { headers: { Cookie: guest }, auth: false })).json()).rev, 0);
});

test('progress: foreign keys, broken JSON, wrong types and huge bodies are refused', async () => {
  for (const data of [{ other: '[]' }, { 'nuit-a-paris:words:v1': '[' }, { 'nuit-a-paris:words:v1': 5 }, { '../../x': '[]' }])
    assert.equal((await call('/api/progress', { method: 'PUT', data: { rev: 1, data } })).status, 400);
  assert.equal((await call('/api/progress', { method: 'PUT', data: { rev: 'x', data: {} } })).status, 400);
  assert.equal((await call('/api/progress', { method: 'PUT', data: { rev: 1, data: { 'nuit-a-paris:words:v1': JSON.stringify('x'.repeat(700_000)) } } })).status, 413);
  const form = await fetch(url + '/api/progress', { method: 'PUT', headers: { Cookie: cookie, 'Content-Type': 'text/plain' }, body: '{}' });
  assert.equal(form.status, 415);
  assert.equal((await (await call('/api/progress')).json()).rev, 1);
});

test('talk: answer, correction and voices; the phrase is spoken once and then comes from the cache', async () => {
  ai.calls.length = tts.calls.length = 0;
  const data = { who: 'baker', history: [{ me: false, fr: 'Bonsoir !' }], text: 'Je suis content' };
  const answer = await (await call('/api/talk', { method: 'POST', data })).json();
  assert.equal(answer.name, 'Марсель, пекарь');
  assert.equal(answer.fr, good.fr);
  assert.equal(answer.fix.ok, false);
  assert.equal(answer.fix.fr, 'Je suis contente.');
  const { body, key } = ai.calls[0];
  assert.equal(key, 'Bearer sk-test-secret');
  assert.deepEqual(body.messages.map((m) => m.role), ['system', 'assistant', 'user']);
  assert.match(body.messages[0].content, /Marcel.*is a man/);
  const clip = await call('/' + answer.audio);
  assert.equal(clip.status, 200);
  assert.equal(clip.headers.get('content-type'), 'audio/mpeg');
  assert.equal((await clip.arrayBuffer()).byteLength, 1000);
  const part = await call('/' + answer.audio, { headers: { Range: 'bytes=0-99' } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), 'bytes 0-99/1000');
  await (await call('/' + answer.fix.audio)).arrayBuffer();
  assert.deepEqual(tts.calls.map((c) => c.voice).sort(), ['f', 'm']);
  await (await call('/api/talk', { method: 'POST', data })).json();
  assert.equal(tts.calls.length, 2, 'the second time nothing is synthesized');
  assert.equal((await call(`/api/voice/${'0'.repeat(32)}.mp3`)).status, 404);
});

test('talk: a correction that only adds punctuation is not shown as a mistake', async () => {
  ai.answer = { ...good, fix: { ok: false, fr: "J’ai faim.", ru: 'Точка.' } };
  const answer = await (await call('/api/talk', { method: 'POST', data: { text: "j'ai faim" } })).json();
  assert.deepEqual(answer.fix, { ok: true });
  ai.answer = good;
});

test('talk: the history and the text are cut, unknown characters become passers-by', async () => {
  ai.calls.length = 0;
  const history = Array.from({ length: 40 }, (_, i) => ({ me: i % 2 === 0, fr: 'a'.repeat(3000) }));
  const answer = await (await call('/api/talk', { method: 'POST', data: { who: '__proto__', woman: true, history: history.slice(0, 3), text: 'b'.repeat(3000) } })).json();
  assert.equal(answer.name, 'Прохожая');
  assert.ok(ai.calls[0].body.messages.every((m, i) => i === 0 || m.content.length <= 300));
  assert.equal((await call('/api/talk', { method: 'POST', data: { history, text: 'x' } })).status, 413);
});

test('talk: a broken answer is asked again once, a refused key is not', async () => {
  ai.calls.length = 0; ai.answer = 'not json';
  assert.equal((await call('/api/talk', { method: 'POST', data: { text: 'Salut' } })).status, 502);
  assert.equal(ai.calls.length, 2);
  ai.calls.length = 0; ai.answer = { ...good, ru: '' };
  assert.equal((await call('/api/talk', { method: 'POST', data: { text: 'Salut' } })).status, 502, 'an answer without a translation is not shown');
  assert.equal(ai.calls.length, 2);
  ai.calls.length = 0; ai.status = 403;
  const res = await call('/api/talk', { method: 'POST', data: { text: 'Salut' } });
  assert.equal(res.status, 429);
  assert.doesNotMatch(await res.text(), /sk-test/);
  assert.equal(ai.calls.length, 1);
  ai.status = 200; ai.answer = good;
});

test('talk: the weekly money limit and the daily message limit stop new requests', async () => {
  const saved = fs.readFileSync(usageFile, 'utf8');
  const usage = JSON.parse(saved);
  assert.ok(usage.usd > 0 && usage.messages.maksym > 0);
  ai.calls.length = 0;
  fs.writeFileSync(usageFile, JSON.stringify({ ...usage, usd: 0.9995 }));
  assert.equal((await call('/api/talk', { method: 'POST', data: { text: 'Salut' } })).status, 429);
  fs.writeFileSync(usageFile, JSON.stringify({ ...usage, messages: { maksym: 50 } }));
  assert.equal((await call('/api/talk', { method: 'POST', data: { text: 'Salut' } })).status, 429);
  assert.equal(ai.calls.length, 0);
  fs.writeFileSync(usageFile, saved);
});

test('weeks start on Monday, 00:00 UTC', () => {
  assert.equal(weekKey(Date.parse('2026-12-20T23:59:59Z')), '2026-12-14');
  assert.equal(weekKey(Date.parse('2026-12-21T00:00:00Z')), '2026-12-21');
});

test('voice cache: the clips not heard for the longest time are removed first', () => {
  const cache = path.join(dir, 'small');
  fs.mkdirSync(cache);
  for (const [i, name] of ['old', 'mid', 'new'].entries()) {
    fs.writeFileSync(path.join(cache, name + '.mp3'), Buffer.alloc(400_000));
    fs.utimesSync(path.join(cache, name + '.mp3'), i + 1, i + 1);
  }
  createVoice({ dir: cache, ttsUrl: 'http://x', maxMb: 0.9 });
  assert.deepEqual(fs.readdirSync(cache).sort(), ['mid.mp3', 'new.mp3']);
});

test('browser and server agree on what the progress is', () => assert.equal(String(PROGRESS_KEY), String(CLIENT_KEY)));
