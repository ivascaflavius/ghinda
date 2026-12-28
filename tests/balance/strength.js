// strength.js
// Whether the hard level is really better than the easy one, by having them play
// each other. It takes a while, so it's not among the everyday tests: the
// workflow runs it when something in js/ai or js/games has changed.
import assert from 'node:assert/strict';
import { createRandom } from '../../js/random.js';
import { profile } from '../../js/ai/characters.js';

function play({ Rules, chooseMove }, options, seed, players, random) {
  let state = Rules.create(options, seed);
  for (let i = 0; i < 20000; i++) {
    if (state.phase === 'over') return state;
    state = Rules.apply(state, state.phase === 'summary' ? { type: 'next' } : chooseMove(Rules.view(state, state.turn), players(state.turn), random));
  }
  throw new Error(`seed ${seed} never ends`);
}

/** sides: how many play against each other. Who is strong goes round, which evens out who is dealt what. */
export function better(kind, { options = () => ({}), games, sides = 2, least }) {
  const [hard, easy] = [profile('ileana', 'greu'), profile('vasile', 'usor')];
  let won = 0;
  for (let seed = 0; seed < games; seed++) {
    const strong = seed % sides;
    const end = play(kind, options(seed), Math.floor(seed / sides), (seat) => (seat % sides === strong ? hard : easy), createRandom(seed + 77));
    if (end.winner === strong) won++;
  }
  assert.ok(won / games > least, `${won} of ${games}`);
}
