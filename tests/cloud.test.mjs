// The browser side of the backend (src/cloud.js) with a fake browser and a fake server: node --test tests/cloud.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const WORDS = 'nuit-a-paris:words:v1', SYNC = 'nuit-a-paris:cloud';
let copy = 0;
// Each test gets its own copy of the module and of the storage. answers: path -> function returning [status, json] or throwing
async function open(answers, storage = {}) {
  const items = new Map(Object.entries(storage)), puts = [];
  globalThis.localStorage = { get length() { return items.size; }, key: (i) => [...items.keys()][i] ?? null, getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)), removeItem: (k) => items.delete(k) };
  globalThis.location = { protocol: 'https:' };
  globalThis.document = { baseURI: 'https://game.test/', addEventListener() {} };
  globalThis.setInterval = () => 0;
  globalThis.fetch = async (url, { method, body, signal }) => {
    const path = url.pathname.replace('/api/', '');
    if (method === 'PUT') { puts.push(JSON.parse(body)); return Response.json({ rev: puts.at(-1).rev + 1 }); }
    const [status, data] = await Promise.race([answers[path](), new Promise((_, no) => signal?.addEventListener('abort', () => no(signal.reason)))]);
    return Response.json(data, { status });
  };
  return { ...await import(`../src/cloud.js?${++copy}`), items, puts };
}
const health = (player) => [200, { app: 'nuit-a-paris', ai: true, player }];
const until = async (check) => { for (let i = 0; i < 100 && !check(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(check()); };
const words = (...list) => JSON.stringify(list);

test('a quick server: the progress of both devices is joined before the game reads it', async () => {
  const game = await open({ health: () => health('maksym'), progress: () => [200, { rev: 4, data: { [WORDS]: words('lune') } }] }, { [WORDS]: words('chat') });
  await game.connectCloud()();
  assert.deepEqual(JSON.parse(game.items.get(WORDS)).sort(), ['chat', 'lune']);
  await until(() => game.puts.length);
  assert.equal(game.puts[0].rev, 4);
});

test('a slow server: the game starts in time, talks and saving come later and nothing on the server is lost', async () => {
  let calls = 0;
  const game = await open({
    health: () => ++calls === 1 ? new Promise(() => {}) : health('maksym'),
    progress: () => [200, { rev: 7, data: { [WORDS]: words('lune') } }],
  }, { [WORDS]: words('chat'), [SYNC]: JSON.stringify({ player: 'maksym', base: {} }) });
  const started = Date.now();
  await game.connectCloud({ wait: 50, retry: [20] })();
  assert.ok(Date.now() - started < 1000);
  assert.equal(game.cloud.online, false);
  await until(() => game.puts.length);
  assert.equal(game.cloud.ai, true);
  assert.equal(game.puts[0].rev, 7);
  assert.deepEqual(JSON.parse(game.puts[0].data[WORDS]).sort(), ['chat', 'lune']);
  assert.equal(game.items.get(WORDS), words('chat'));          // the running game's own storage is not changed under it
});

test('a late connection never mixes the progress of two players', async () => {
  let calls = 0;
  const game = await open({ health: () => { if (++calls === 1) throw new TypeError('no network'); return health('guest'); }, progress: () => assert.fail('must not be read') },
    { [WORDS]: words('chat'), [SYNC]: JSON.stringify({ player: 'maksym', base: {} }) });
  await game.connectCloud({ retry: [10] })();
  await until(() => game.cloud.online);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(game.puts.length, 0);
});

test('a copy without a backend (GitHub Pages) asks once and stays offline', async () => {
  let calls = 0;
  const game = await open({ health: () => { calls++; return [404, {}]; } });
  await game.connectCloud({ retry: [5] })();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(calls, 1);
  assert.equal(game.cloud.online, false);
});
