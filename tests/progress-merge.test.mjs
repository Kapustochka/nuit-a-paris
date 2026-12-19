import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeProgress } from '../src/progress-merge.js';

const W = 'nuit-a-paris:words:v1', R = 'nuit-a-paris:review:v1', E = 'nuit-a-paris:evening:v1';
const pack = (data) => Object.fromEntries(Object.entries(data).map(([key, value]) => [key, JSON.stringify(value)]));
const merge = (base, mine, theirs) => Object.fromEntries(Object.entries(mergeProgress(pack(base), pack(mine), pack(theirs))).map(([k, v]) => [k, JSON.parse(v)]));

test('words from both devices stay, also when one side has nothing', () => {
  assert.deepEqual(merge({}, { [W]: ['a', 'b'] }, { [W]: ['b', 'c'] })[W].sort(), ['a', 'b', 'c']);
  assert.deepEqual(merge({}, {}, { [W]: ['c'] }), { [W]: ['c'] });
  assert.deepEqual(merge({}, { [W]: ['c'] }, {}), { [W]: ['c'] });
});

test('review: the side that changed wins, also when a word was forgotten', () => {
  const old = { due: 100, streak: 2 }, forgot = { due: 50, streak: 0, again: true }, later = { due: 900, streak: 3 };
  assert.deepEqual(merge({ [R]: { w: old } }, { [R]: { w: forgot } }, { [R]: { w: old } })[R].w, forgot);
  assert.deepEqual(merge({ [R]: { w: old } }, { [R]: { w: old } }, { [R]: { w: forgot } })[R].w, forgot);
  assert.deepEqual(merge({ [R]: { w: old } }, { [R]: { w: forgot } }, { [R]: { w: later } })[R].w, later);
  assert.deepEqual(merge({}, { [R]: { x: old } }, { [R]: { y: old } })[R], { x: old, y: old });
});

test('evening: the newer evening wins, the same evening keeps everything done', () => {
  const a = { key: '2026-12-19', plan: ['talk'], done: { talk: 2, star: 1 }, bravo: false };
  const b = { key: '2026-12-19', plan: ['talk'], done: { talk: 1, word: 3 }, bravo: true };
  assert.deepEqual(merge({}, { [E]: a }, { [E]: b })[E], { ...b, done: { talk: 2, star: 1, word: 3 } });
  assert.deepEqual(merge({}, { [E]: a }, { [E]: { ...b, key: '2026-12-18' } })[E], a);
});

test('a session that did not see the other device does not erase its finds', () => {
  // this device loaded ['a'], the other one added 'b', then this one added 'c'
  assert.deepEqual(merge({ [W]: ['a'] }, { [W]: ['a', 'c'] }, { [W]: ['a', 'b'] })[W].sort(), ['a', 'b', 'c']);
});

test('damaged and foreign keys are ignored', () => {
  assert.deepEqual(mergeProgress({}, { [W]: '[', other: '1' }, { [W]: '["a"]' }), { [W]: '["a"]' });
});
