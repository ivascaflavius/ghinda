// What's on somebody's device, or in a file of theirs, from an older version or
// changed by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS } from '../js/kinds.js';
import { profile } from '../js/ai/characters.js';
import { createRandom } from '../js/random.js';

test('games begun in older versions are played to their end', () => {
  const player = profile('hans', 'usor');
  for (const { version, people, state } of JSON.parse(readFileSync(new URL('saved.json', import.meta.url), 'utf8'))) {
    const kind = KINDS[state.game];
    const { Rules } = kind;
    const name = `${state.game} from ${version}`;
    assert.equal(people.length, kind.seats(state.options), name);
    const random = createRandom(3);
    let now = state;
    for (let i = 0; i < 6000 && now.phase !== 'over'; i++) {
      if (now.cut === null) now = Rules.cut(now, 0);
      now = Rules.apply(now, now.phase === 'summary' ? { type: 'next' } : kind.chooseMove(Rules.view(now, now.turn), player, random));
    }
    assert.equal(now.phase, 'over', name);
  }
});

test('what is damaged in a file is left out, and the rest is kept', async () => {
  const before = globalThis.localStorage;
  const kept = new Map();
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); }, removeItem: (k) => { kept.delete(k); } };
  try {
    const Progress = await import('../js/progress.js');
    const { habits, history } = await import('../js/habits.js');
    const data = Progress.unpack(JSON.stringify({ app: 'ghinda', version: 1, data: {
      'settings.v1': { v: 3, games: null, seen: 'cut', sound: '80', signs: true, points: [], from: 'hans', music: 12 },
      'incuietori.v1': { done: null, at: 7 }, 'joc.v1': { weeks: null, bids: 3, seen: 5 }, 'daily.v1': { last: 5 }, 'wedding.v1': { at: 2, guests: null }, 'wins.v1': { florea: 2 },
    } }));
    Progress.restore(data);
    const { getOptions, getSettings } = await import('../js/settings.js?damaged');
    const { games, seen, sound, signs, points, from, music } = getSettings();
    assert.deepEqual({ games, seen, sound, signs, points, from, music }, { games: {}, seen: [], sound: 80, signs: true, points: null, from: 'hans', music: 12 });
    assert.deepEqual(getOptions('cruce'), {});
    assert.deepEqual(Progress.getLocks(), { done: [], at: 7 });
    assert.equal(Progress.getDays(), null);
    assert.equal(Progress.getFair(), null);
    assert.equal(Progress.winsWith('florea'), 2);
    assert.equal(habits().seen, 5);
    assert.equal(history('2026-12-31').columns.length, 12);
    const good = { at: 1, won: 1, guests: ['florea'], took: [true] };
    Progress.setFair(good);
    assert.deepEqual(Progress.getFair(), good);
  } finally { globalThis.localStorage = before; }
});
