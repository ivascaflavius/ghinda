// What Hans says once a game is over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../js/kinds.js';
import { T } from '../js/text.js';
import { en } from '../js/text/en.js';
import { profile } from '../js/ai/characters.js';
import { createRandom } from '../js/random.js';
import { SLIPS, choices, slipOf, turningPoint } from '../js/hindsight.js';
import { draws, roleOf, sumUp, toldOfLies, turnedAt21 } from '../js/hans.js';

const whole = (text) => { assert.ok(text && text === text.trim()); assert.doesNotMatch(text, /undefined|NaN|null|  | ,|\.\./, text); };
const NAMES = ['Tu', 'Florea', 'Hans', 'Ileana'];
// The player does whatever comes, the others play as they do.
function play(id, options, seed, each) {
  const { Rules, chooseMove } = KINDS[id];
  const random = createRandom(seed);
  let state = Rules.create(options, seed);
  while (state.phase !== 'over') {
    const moves = Rules.legalMoves(state, state.turn);
    const before = state;
    const move = state.phase === 'summary' ? { type: 'next' } : state.turn ? chooseMove(Rules.view(state, state.turn), profile('florea', 'mediu'), random) : moves[Math.floor(random() * moves.length)];
    state = Rules.apply(state, move);
    each(before, move, state);
  }
}

test('Hans sees Twenty-one again as it was at each card', () => {
  let found = 0;
  for (let seed = 0; seed < 60; seed++) {
    let seen = [];
    play('douazecisiunu', { players: 2 + (seed % 3), target: 1 }, seed, (before, move, after) => {
      if (before.phase === 'play' && before.turn === 0) seen.push({ view: KINDS.douazecisiunu.Rules.view(before, 0), drew: move.type === 'draw' });
      if (after.phase !== 'summary' || before.phase === 'summary') return;
      const told = draws(after);
      assert.equal(told.length, seen.length, `${seed}`);
      told.forEach(({ view, drew }, i) => {
        assert.equal(drew, seen[i].drew);
        for (const what of ['hand', 'shown', 'bank', 'bets']) assert.deepEqual(view[what], seen[i].view[what], `${seed} ${what}`);
      });
      seen = [];
      const wrong = turnedAt21(after);
      if (wrong) { found++; whole(T.hans.worst21(T.hans.at21(wrong), after.dealNo)); }
    });
  }
  assert.ok(found > 20, String(found));
});

test('at Twenty-one a sure loss is a mistake, and a lucky card does not make it right', () => {
  const at = (mine, bank, others = {}) => turnedAt21({ phase: 'summary', hands: [mine, bank], bank: 1, bets: [2, null], done: [true, true], out: [false, false], stock: [], summary: { change: [2, -2] }, options: { players: 2 }, dealNo: 0, ...others });
  const lucky = at(['rosu-10', 'verde-9', 'duba-2'], ['ghinda-9', 'duba-8']); // 21, but only two cards helped
  assert.deepEqual([lucky.total, lucky.drew], [19, true]);
  assert.ok(lucky.out > 0.8);
  assert.deepEqual([at(['rosu-2', 'verde-8'], ['ghinda-9', 'duba-8']).drew, at(['rosu-2', 'verde-8'], ['ghinda-9', 'duba-8']).out], [false, 0]);
  assert.equal(at(['rosu-10', 'verde-10'], ['ghinda-as', 'duba-10']), null, 'lost, though nothing was wrong');
});

test('the lies are counted as they were told', () => {
  const kinds = new Set();
  for (let seed = 0; seed < 60; seed++) {
    let last;
    let [claims, lied, accused, believed] = [0, 0, 0, 0];
    play('minti', { players: 2 + (seed % 3) }, seed, (before, move, after) => {
      if (before.phase === 'play' && before.turn === 0) {
        const lie = before.card.split('-')[1] !== before.claim;
        if (move.type === 'claim') { claims++; if (before.card.split('-')[1] !== move.rank) lied++; }
        if (move.type === 'accuse') accused++;
        if (move.type === 'believe' && lie) believed++;
      }
      if (after.phase === 'summary') last = after;
    });
    const told = toldOfLies(last);
    assert.deepEqual([told.claims, told.lied, told.accused, told.believed], [claims, lied, accused, believed], `${seed}`);
    assert.equal(told.list.filter((one) => one.what === 'believed').length, believed);
    whole(T.hans.lies(told, NAMES));
    for (const one of told.list) { kinds.add(one.what); const { who, text } = T.hans.claim(one, NAMES); whole(who); whole(text); }
  }
  assert.deepEqual([...kinds].sort(), ['believed', 'caught', 'wrong']);
});

test('a claim that could not be true is said to be so', () => {
  const log = ['rosu', 'verde', 'duba', 'ghinda'].map((suit) => ({ seat: 0, rank: 'as', by: 1, card: `${suit}-as`, lied: false }));
  const told = toldOfLies({ log: [...log, { seat: 1, rank: 'as', by: null }], drawn: [log.map((e) => e.card), ['rosu-7']], purse: [20, 20] });
  assert.deepEqual([told.believed, told.impossible, told.list.at(-1).impossible], [1, 1, true]);
});

test('Hans says what he was himself, before he judges', () => {
  const said = new Set();
  for (const mate of [true, false]) for (const won of [true, false]) for (const his of mate ? [won] : won ? [false] : [true, false]) said.add(roleOf({ mate, won, his }));
  for (const { sat } of [T.hans, en.hans]) {
    assert.deepEqual(Object.keys(sat).sort(), [...said].sort());
    Object.values(sat).forEach((ways) => { assert.equal(ways.length, 2); ways.forEach(whole); });
  }
  assert.equal(roleOf({ mate: false, won: false, his: true }), 'winner');
  assert.equal(roleOf({ mate: false, won: true, his: false }), 'beaten');
});

test('the rounds put together, and every sort of mistake has words', async () => {
  assert.deepEqual(sumUp([{ deal: 0, loss: 0 }, { deal: 1, loss: 1 }, { deal: 2, loss: 3 }]), { rounds: 3, clean: 1, worst: { deal: 2, loss: 3 } });
  assert.equal(sumUp([{ deal: 0, loss: 0 }]).worst, null);
  for (const game of ['cruce', 'douazecisiunu']) for (const [n, clean] of [[1, 0], [1, 1], [2, 1], [20, 3]]) whole(T.hans.rounds(n, clean, game));
  for (const card of ['rosu-as', null]) for (const instead of ['duba-7', null]) for (const at of [0, 2]) for (const single of [true, false]) whole(T.hans.worst({ deal: at, at, card, instead }, single));
  for (const id of ['cruce', 'septic', 'saizecisase']) {
    let slips = 0;
    for (let seed = 0; seed < 24 && slips < 6; seed++) {
      const { Rules } = KINDS[id];
      const random = createRandom(seed);
      let state = Rules.create({ players: 2 }, seed);
      while (state.phase !== 'summary') { const moves = Rules.legalMoves(state, state.turn); state = Rules.apply(state, moves[Math.floor(random() * moves.length)]); }
      const found = await turningPoint(state);
      if (!found) continue;
      slips++;
      assert.ok(SLIPS[id].includes(slipOf(found, id)), `${id} ${seed}`);
    }
    assert.ok(slips > 1, id);
  }
});

test('Hans speaks only when his card would really have changed the round', async () => {
  for (const id of ['cruce', 'septic', 'saizecisase']) {
    const { Rules, chooseMove } = KINDS[id];
    const toEnd = (state, random) => { while (state.phase === 'play') state = Rules.apply(state, chooseMove(Rules.view(state, state.turn), profile('florea', 'mediu'), random)); return state.summary.change[0] - state.summary.change[1]; };
    let [said, right] = [0, 0];
    for (let seed = 0; seed < 60 && said < 8; seed++) {
      const random = createRandom(seed);
      let state = Rules.create({ players: 2 }, seed);
      while (state.phase !== 'summary') { const moves = Rules.legalMoves(state, state.turn); state = Rules.apply(state, state.turn ? chooseMove(Rules.view(state, state.turn), profile('florea', 'mediu'), random) : moves[Math.floor(random() * moves.length)]); }
      const found = await turningPoint(state);
      if (!found) continue;
      said++;
      assert.ok(['mine', 'theirs', 'both'].includes(found.whose));
      whole(T.review.why(found.loss, id, found.whose));
      const { state: then } = choices(state).find((one) => one.view.hand.join() === found.view.hand.join() && one.card === found.card);
      // Other people, and other luck, than those he tried it with himself.
      let gain = 0;
      for (let i = 0; i < 12; i++) gain += [found.instead, found.card].map((card) => toEnd(Rules.apply(then, card ? { type: 'card', card } : { type: 'stop' }), createRandom(i + 5000))).reduce((a, b) => a - b);
      if (gain > 0) right++;
    }
    assert.ok(said >= 5 && right >= said - 1, `${id}: ${right} of ${said}`);
  }
});
