// The locks, the first round with badea Vasile, what's noted about how you
// play, the stories, and Hans at Șeptic and at 66.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCKS } from '../js/data/locks.js';
import * as Locks from '../js/locks.js';
import * as Lesson from '../js/lesson.js';
import { KINDS } from '../js/kinds.js';
import { T } from '../js/text.js';
import { IDS } from '../js/ai/characters.js';
import { createRandom } from '../js/random.js';
import { choices, SLIPS, turningPoint } from '../js/hindsight.js';

test('every lock can be opened, and only by the right first choice', () => {
  assert.equal(LOCKS.length, 60);
  assert.equal(new Set(LOCKS.map((lock) => JSON.stringify(lock.hands))).size, 60);
  for (const [i, lock] of LOCKS.entries()) {
    const known = new Map();
    let state = Locks.start(lock);
    const cards = lock.hands.flat();
    assert.equal(new Set(cards).size, cards.length);
    assert.ok(cards.length === lock.hands[0].length * 4);
    let choice = false;
    while (Locks.outcome(state) === null) {
      if (state.turn === 0) {
        const right = Locks.right(state, known);
        assert.ok(right.length, `lock ${i + 1}`);
        if (!choice && Locks.legal(state).length > 1) { choice = true; assert.equal(right.length, 1, `lock ${i + 1}`); }
        state = Locks.give(state, right[0]);
      } else state = Locks.give(state, Locks.answer(state, known));
    }
    assert.equal(Locks.outcome(state), true, `lock ${i + 1}`);
    assert.ok(choice);
    assert.ok(T.locks.goals[lock.goal.what](lock.goal.n));
  }
});

test('the first round goes as badea Vasile says', () => {
  assert.equal(T.lesson.tips.length, 7);
  let state = Lesson.begin();
  const { Rules } = KINDS.cruce;
  const steps = [];
  while (state.phase !== 'summary') {
    if (state.turn === 0) steps.push(Lesson.step(state));
    const move = Lesson.MOVES[Lesson.at(state)];
    assert.ok(move, 'he knows what comes next');
    const same = Rules.legalMoves(state, state.turn).find((m) => m.type === move.type && m.card === move.card && m.value === move.value);
    assert.ok(same, JSON.stringify(move));
    state = Rules.apply(state, same);
  }
  assert.deepEqual(steps, [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual([state.bid, state.summary.made[0], state.summary.kept], [2, 4, true]);
});

test('Hans sees Șeptic and 66 again as they were', async () => {
  let found = 0;
  for (const id of ['septic', 'saizecisase']) {
    const { Rules } = KINDS[id];
    for (let seed = 0; seed < 12; seed++) {
      const random = createRandom(seed);
      const options = Rules.OPTIONS.players ? { players: Rules.OPTIONS.players[seed % Rules.OPTIONS.players.length] } : {};
      let state = Rules.create(options, seed);
      if (Rules.cut && state.cut === null) state = Rules.cut(state, 5);
      const seen = [];
      for (let i = 0; i < 300 && state.phase !== 'summary'; i++) {
        const moves = Rules.legalMoves(state, state.turn);
        const move = moves[Math.floor(random() * moves.length)];
        if (state.turn === 0 && ['card', 'stop'].includes(move.type)) seen.push([move.card ?? null, [...Rules.view(state, 0).hand].sort().join()]);
        state = Rules.apply(state, move);
      }
      const told = choices(state);
      assert.ok(told.length, `${id} ${seed}`);
      for (const { card, view } of told) assert.ok(seen.some(([was, hand]) => was === (card ?? null) && hand === [...view.hand].sort().join()), `${id} ${seed} ${card}`);
      const point = seed < 5 && await turningPoint(state);
      if (point) { found++; assert.doesNotMatch(T.review.instead(point.instead) + T.review.why(point.loss, id), /undefined|NaN|null/); }
    }
  }
  assert.ok(found > 1);
});

test('what is noted about the player', async () => {
  const kept = new Map();
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const Habits = await import('../js/habits.js');
  assert.equal(Habits.habits().bids, null);
  for (let i = 0; i < 4; i++) Habits.noteBid({ bid: 3, made: 2, kept: false });
  Habits.noteMate('hans', true);
  Habits.noteMate('hans', false);
  for (const round of ['a', 'b', 'c', 'c']) Habits.noteSlip(round, 'greu');
  Habits.noteSlip('d', null);
  const { bids, mates, seen, clean, slip, times } = Habits.habits();
  assert.deepEqual([bids.n, bids.said, bids.made, bids.kept, bids.verdict], [4, 3, 2, 0, 'mult']);
  assert.deepEqual(mates, [{ id: 'hans', won: 1, played: 2 }]);
  assert.deepEqual([seen, clean, slip, times], [4, 1, 'greu', 3]);
  for (const what of SLIPS) assert.ok(T.habits.slips[what]);
  delete globalThis.localStorage;
});

test('what is noted week by week: columns up to today, and how it goes against before', async () => {
  const kept = new Map([['ghinda.joc.v1', JSON.stringify({ bids: [2, 5, 4, 1], mates: {}, slips: {}, seen: 2, clean: 1, last: 'x' })]]); // from before 1.29
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const Habits = await import('../js/habits.js');
  assert.equal(Habits.history('2026-12-28').columns.reduce((n, one) => n + one.played, 0), 0);
  for (let i = 0; i < 6; i++) { Habits.noteGame('cruce', i < 2, '2026-11-04'); Habits.noteGame('septic', i < 5, '2026-12-27'); }
  Habits.noteGame('cruce', true, '2026-12-28'); // a Monday, so a new week
  Habits.noteBid({ bid: 2, made: 2, kept: true }, '2026-12-28');
  const { columns, trends } = Habits.history('2026-12-30');
  assert.equal(columns.length, Habits.COLUMNS);
  assert.deepEqual(columns.slice(-2), [{ from: '2026-12-21', won: 5, played: 6 }, { from: '2026-12-28', won: 1, played: 1 }]);
  assert.deepEqual(trends.games, { then: 2 / 6, now: 6 / 7 });
  assert.equal(trends.bids, null, 'too few to say anything');
  const months = Habits.history('2027-01-05', 'months', 'cruce').columns;
  assert.deepEqual(months.slice(-3), [{ from: '2026-11', won: 2, played: 6 }, { from: '2026-12', won: 1, played: 1 }, { from: '2027-01', won: 0, played: 0 }]);
  assert.deepEqual(Habits.gamesPlayed().sort(), ['cruce', 'septic']);
  assert.equal(Habits.habits().bids.n, 3);
  // No more than about a year is kept.
  for (let i = 0; i < 90; i++) Habits.noteGame('popa', true, new Date(Date.UTC(2027, 0, 4 + i * 7)).toISOString().slice(0, 10));
  assert.equal(Object.keys(JSON.parse(kept.get('ghinda.joc.v1')).weeks).length, 60);
  delete globalThis.localStorage;
});

test('every host has a story', () => {
  for (const id of IDS) {
    const { title, text } = T.stories[id];
    assert.ok(title && text.length === 3, id);
    const words = text.join(' ').split(/\s+/).length;
    assert.ok(words > 60 && words < 140, `${id}: ${words}`);
    assert.doesNotMatch(T.stories.of(T.people[id].name), /lui Ileana/);
  }
});
