// The rounds that are kept, and the challenge of the week.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../js/kinds.js';
import { profile } from '../js/ai/characters.js';
import { createRandom } from '../js/random.js';
import { dareOf, isMet, KINDS_OF } from '../js/challenge.js';
import * as en from '../js/text/en.js';
import * as ro from '../js/text/ro.js';
import { retell } from '../js/review.js';
import { pointsOf } from '../js/deck.js';

const store = (kept = new Map()) => ({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); }, removeItem: (k) => { kept.delete(k); } });
function roundOf(game, seed) {
  const { Rules, chooseMove } = KINDS[game];
  const random = createRandom(seed);
  let state = Rules.create({}, seed);
  while (state.phase !== 'summary') state = Rules.apply(state, chooseMove(Rules.view(state, state.turn), { ...profile('hans', 'usor'), note: {} }, random));
  return state;
}
const PEOPLE = { 2: [null, 'hans'], 4: [null, 'florea', 'hans', 'aron'] };

test('a round that was kept is told again just as it was', async () => {
  globalThis.localStorage = store();
  const { inAlbum, isFull, keep, KEEPS, kept, keyOf, MOST, takeOut } = await import('../js/album.js');
  for (const game of KEEPS) {
    const state = roundOf(game, 5);
    const { Rules } = KINDS[game];
    const people = PEOPLE[state.hands.length];
    assert.ok(keep(state, people, '2027-01-01'));
    assert.ok(keep(state, people, '2027-01-01'), 'twice is once');
    const again = retell(kept()[0], { ...Rules, worth: Rules.worth ?? pointsOf }, people.length);
    assert.deepEqual(again, retell(state, { ...Rules, worth: Rules.worth ?? pointsOf }, people.length), game);
    assert.ok(inAlbum(keyOf(state)));
  }
  assert.equal(kept().length, 3);
  for (let seed = 10; !isFull(); seed++) keep(roundOf('septic', seed), PEOPLE[2], '2027-01-02');
  assert.equal(kept().length, MOST);
  assert.equal(keep(roundOf('septic', 99), PEOPLE[2], '2027-01-02'), false);
  takeOut(kept()[0].key);
  assert.equal(kept().length, MOST - 1);
  // What somebody changed by hand in a file is left out.
  const rounds = kept();
  localStorage.setItem('ghinda.album.v1', JSON.stringify({ rounds: [null, { ...rounds[0], tricks: 'x' }, { ...rounds[0], people: [null, 'x'] }, { ...rounds[0], change: [] }, rounds[1]] }));
  assert.equal(kept().length, 1);
  localStorage.setItem('ghinda.album.v1', '{"rounds":5}');
  assert.deepEqual(kept(), []);
  delete globalThis.localStorage;
});

test('a challenge each week, never the same one twice in a row, and told in both languages', () => {
  const weeks = Array.from({ length: 48 }, (_, i) => new Date(Date.UTC(2027, 0, 4 + 7 * i)).toISOString().slice(0, 10));
  const dares = weeks.map(dareOf);
  dares.slice(1).forEach((one, i) => assert.ok(one.id !== dares[i].id && one.host !== dares[i].host, one.week));
  assert.equal(new Set(dares.map(({ id }) => id)).size, KINDS_OF.length);
  assert.equal(new Set(dares.map(({ id, host }) => id + host)).size, 48, 'each with everybody before any comes back');
  [ro, en].forEach((words) => { const all = Object.values(words).find((one) => one?.dare); assert.deepEqual(Object.keys(all.dare.what).sort(), [...KINDS_OF].sort()); });
  const met = (id, game, state, more) => isMet({ id, game, host: 'hans' }, { won: true, level: 'mediu', people: [null, 'hans'], state: { game, ...state }, ...more });
  assert.ok(met('cruce', 'cruce', { score: [11, 3] }));
  assert.ok(!met('cruce', 'cruce', { score: [11, 3] }, { people: [null, 'aron'] }));
  assert.ok(!met('cruce', 'cruce', { game: 'septic', score: [3, 1] }));
  assert.ok(met('curat', 'septic', { score: [3, 0] }) && !met('curat', 'septic', { score: [3, 1] }));
  assert.ok(met('departe', 'saizecisase', { score: [7, 4] }) && !met('departe', 'saizecisase', { score: [7, 5] }));
  assert.ok(!met('greu', 'cruce', { score: [11, 3] }) && met('greu', 'cruce', { score: [11, 3] }, { level: 'greu' }));
  const log = [1, 1, 1].map(() => ({ seat: 1, by: 0, lied: true }));
  assert.ok(met('prinse', 'minti', { log, score: [0, 30] }, { won: false }) && !met('prinse', 'minti', { log: log.slice(1), score: [0, 30] }));
});
