import test from 'node:test';
import assert from 'node:assert/strict';
import { follow, spread, turnOf } from '../js/path.js';
import { KINDS } from '../js/kinds.js';
import { profile } from '../js/ai/characters.js';
import { createRandom } from '../js/random.js';

test('the score is followed from the start to the end of every game that has one', () => {
  for (const [id, options] of [['cruce', { target: 5 }], ['septic', { target: 2 }], ['american', { target: 10, players: 3 }], ['saizecisase', { target: 5 }], ['douazecisiunu', { target: 1, players: 3 }], ['minti', { players: 3 }]]) {
    const { Rules, chooseMove } = KINDS[id];
    const random = createRandom(5);
    let state = Rules.cut(Rules.create(options, 11), 0);
    let path = follow(undefined, state);
    const start = [...state.score];
    let rounds = 0;
    for (let i = 0; state.phase !== 'over' && i < 20000; i++) {
      const was = state.phase;
      state = Rules.apply(state, was === 'summary' ? { type: 'next' } : chooseMove(Rules.view(state, state.turn), profile('ileana', 'mediu'), random));
      if (state.phase === 'summary' && was !== 'summary') rounds++;
      path = follow(path, state);
      path = follow(path, state); // told twice, as after a pause, it's still one
    }
    assert.equal(state.phase, 'over', id);
    assert.deepEqual(path.points[0], start, id);
    assert.deepEqual(path.points.at(-1), state.score, id);
    assert.equal(path.points.length - 1, id === 'minti' ? state.log.length : rounds, id);
  }
});

test('nothing is made up for a game that began before, or that has no score', () => {
  assert.equal(follow(undefined, { game: 'cruce', score: [4, 2], dealNo: 3, phase: 'play' }), undefined);
  assert.equal(follow(undefined, { game: 'popa', score: [0, 0, 0], dealNo: 0, phase: 'play' }), undefined);
});

test('where the winner went ahead for good', () => {
  assert.equal(turnOf([[0, 0], [0, 2], [3, 2], [3, 4], [4, 4], [6, 4]], 0), 5);
  assert.equal(turnOf([[0, 0], [2, 0], [3, 2]], 0), null, 'never behind');
});

test('names at the end of the lines keep apart and stay where they belong', () => {
  assert.deepEqual(spread([0.1, 0.8], 0.2), [0.1, 0.8]);
  for (const heights of [[0.5, 0.5, 0.5, 0.5], [0.95, 0.9, 1, 0.1], [0, 0.02, 0.9, 0.91]]) {
    const places = spread(heights, 0.2);
    const order = [...places].sort((a, b) => a - b);
    order.slice(1).forEach((at, i) => assert.ok(at - order[i] >= 0.2 - 1e-9, String(places)));
    assert.ok(order.at(-1) <= 1 + 1e-9 && order[0] >= -1e-9, String(places));
  }
});
