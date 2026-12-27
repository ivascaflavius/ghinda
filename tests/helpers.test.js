// Whoever looks on, Hans after the round, the evening of the week and the
// rules at somebody's house.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../js/kinds.js';
import { T } from '../js/text.js';
import { IDS, profile } from '../js/ai/characters.js';
import { createRandom } from '../js/random.js';
import { choices, turningPoint } from '../js/hindsight.js';
import { GAMES, gamesOf, weekOf } from '../js/evening.js';
import { houseAt, rulesAt } from '../js/hosts.js';

const round = (id, options, seed) => {
  const { Rules } = KINDS[id];
  const random = createRandom(seed);
  let state = Rules.create(options, seed);
  if (seed % 2) state = Rules.cut(state, 7);
  while (state.phase !== 'summary') { const moves = Rules.legalMoves(state, state.turn); state = Rules.apply(state, moves[Math.floor(random() * moves.length)]); }
  return state;
};

test('advice is a legal move, and there are words for it in every game', () => {
  const said = new Set();
  for (const [id, kind] of Object.entries(KINDS)) {
    if (kind.live) continue;
    for (let seed = 0; seed < 24; seed++) {
      const random = createRandom(seed);
      const options = Object.fromEntries(Object.entries(kind.Rules.OPTIONS).map(([name, values]) => [name, values[seed % values.length]]));
      let state = kind.Rules.create(options, seed);
      for (let i = 0; i < 60 && state.phase !== 'over'; i++) {
        const moves = kind.Rules.legalMoves(state, state.turn);
        if (state.turn === 0 && ['bid', 'bet', 'play'].includes(state.phase)) {
          const view = kind.Rules.view(state, 0);
          const best = kind.chooseMove(view, profile(IDS[seed % 6], 'usor'), random);
          kind.Rules.apply(state, best);
          said.add(best.type);
          for (const who of IDS) assert.doesNotMatch(T.chibit.says[who](T.chibit.would(id, best, view)), /undefined|null|  /);
        }
        state = kind.Rules.apply(state, moves[Math.floor(random() * moves.length)]);
      }
    }
  }
  for (const type of ['card', 'bid', 'bet', 'draw', 'stop', 'pass', 'suit', 'claim', 'believe', 'accuse']) assert.ok(said.has(type), type);
});

test('a round of Cruce is dealt again exactly, up to each card of the player', () => {
  for (let seed = 0; seed < 150; seed++) {
    const state = round('cruce', { players: [4, 2, 3][seed % 3], bidAfter: seed % 5 ? 6 : 3, callOn: seed % 4 ? 'lead' : 'any' }, seed);
    const mine = state.tricks.slice(0, state.tricks.length - (state.claimed?.cards.length ?? 0)).flatMap(({ cards }) => cards).filter((p) => p.seat === 0);
    const told = choices(state);
    assert.deepEqual(told.map((c) => c.card), mine.map((p) => p.card), `${seed}`);
    for (const { view, card } of told) { assert.ok(view.hand.includes(card)); assert.ok(!('hands' in view)); }
  }
});

test('Hans finds the card that cost the most, and says it in whole words', async () => {
  let found = 0;
  for (let seed = 0; seed < 9; seed++) {
    const state = round('cruce', { players: [4, 2, 3][seed % 3] }, seed);
    const point = await turningPoint(state);
    if (!point) continue;
    found++;
    assert.notEqual(point.card, point.instead);
    assert.ok(point.loss > 0.5);
    assert.doesNotMatch(`${T.review.at(point.at + 1)} ${T.review.instead(point.instead)} ${T.review.why(point.loss)}`, /undefined|NaN/);
  }
  assert.ok(found > 2, String(found));
  assert.equal(await turningPoint({ game: 'septic' }), null);
});

test('the evening is the same all week, and changes on Monday', () => {
  assert.equal(weekOf('2026-12-27'), '2026-12-21');
  assert.equal(weekOf('2026-12-28'), '2026-12-28');
  assert.equal(weekOf('2027-01-01'), '2026-12-28');
  assert.deepEqual(gamesOf('2026-12-21'), gamesOf('2026-12-21'));
  assert.notDeepEqual(gamesOf('2026-12-21'), gamesOf('2026-12-28'));
  for (let i = 0; i < 80; i++) {
    const games = gamesOf(weekOf(new Date(Date.UTC(2027, 0, 4 + i * 7)).toISOString().slice(0, 10)));
    assert.equal(games.length, GAMES);
    assert.equal(new Set(games.map((g) => g.game)).size, GAMES);
    assert.ok(games.some((g) => g.game === 'cruce') && !games.some((g) => g.game === 'popa'));
    for (const { guest, others, game } of games) { assert.equal(new Set([guest, ...others]).size, IDS.length); assert.ok(KINDS[game]); }
  }
});

test('the rules at somebody\'s house are rules there are', () => {
  for (const id of IDS) for (const kind of Object.values(KINDS)) {
    for (const [name, value] of Object.entries(rulesAt(id, kind.id))) {
      assert.ok(kind.house.includes(name), `${id} ${name}`);
      assert.ok(kind.Rules.OPTIONS[name].includes(value) && value !== kind.Rules.DEFAULTS[name], `${id} ${name}`);
    }
    assert.deepEqual(Object.keys(houseAt(id, kind)), kind.house);
  }
});
