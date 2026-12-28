// Șeptic and Sixty-six. Cruce has its own file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../js/kinds.js';
import { DECK_24, DECK_32 } from '../js/deck.js';
import { createRandom } from '../js/random.js';
import * as Septic from '../js/games/septic.js';
import * as Sase from '../js/games/saizecisase.js';
import { chooseMove as playSeptic } from '../js/ai/septic.js';
import { profile } from '../js/ai/characters.js';

const some = (list, random) => list[Math.floor(random() * list.length)];
function run(Rules, options, seed, pick, check = () => {}) {
  let state = Rules.create(options, seed);
  for (let i = 0; i < 20000; i++) {
    if (state.phase === 'over') return state;
    check(state);
    state = Rules.apply(state, state.phase === 'summary' ? { type: 'next' } : pick(state, state.turn));
  }
  throw new Error(`seed ${seed} never ends`);
}
const everyCard = (s) => [...s.hands.flat(), ...s.stock, ...s.trick.map((p) => p.card), ...s.tricks.flatMap((t) => t.cards.map((p) => p.card))];

for (const [name, Rules, deck] of [['Șeptic', Septic, DECK_32], ['66', Sase, DECK_24]]) {
  test(`${name}: 1000 random games end and lose no card`, () => {
    for (let seed = 0; seed < 1000; seed++) {
      const random = createRandom(seed);
      const options = Object.fromEntries(Object.entries(Rules.OPTIONS).map(([key, values]) => [key, some(values, random)]));
      const end = run(Rules, options, seed, (s, seat) => some(Rules.legalMoves(s, seat), random), (s) => {
        assert.deepEqual(everyCard(s).sort(), [...(options.players === 3 && Rules === Septic ? Septic.DECK_30 : deck)].sort());
        assert.equal(new Set(s.hands.map((h) => h.length)).size <= 2, true);
        if (s.phase === 'summary' && Rules === Septic) assert.equal(s.points.reduce((a, b) => a + b), 8);
      });
      assert.ok(end.score[end.winner] >= end.options.target);
    }
  });
  test(`${name}: nobody sees the cards of the others, the pack or the seed`, () => {
    const s = Rules.create({ players: 4 }, 3);
    const v = Rules.view(s, 0);
    const text = JSON.stringify(v);
    const hidden = [...s.hands.slice(1).flat(), ...s.stock].filter((card) => card !== s.up);
    hidden.forEach((card) => assert.ok(!text.includes(`"${card}"`), card));
    assert.ok(!('seed' in v));
  });
}

// ---- Șeptic
const septic = (change) => ({ ...Septic.create({ players: 2 }), turn: 0, leader: 0, stock: [], ...change });
const card = (c) => ({ type: 'card', card: c });

test('Șeptic: a seven or the same card takes, whatever the suit', () => {
  const win = (...cards) => Septic.winning(cards.map((c, seat) => ({ seat, card: c }))).seat;
  assert.equal(win('verde-10', 'rosu-as'), 0);
  assert.equal(win('verde-10', 'rosu-10'), 1);
  assert.equal(win('verde-10', 'duba-7'), 1);
  assert.equal(win('verde-10', 'duba-7', 'rosu-as', 'ghinda-10'), 3, 'the last one takes it');
});

test('Șeptic: who began may go on or stop, but only while losing', () => {
  let s = septic({ hands: [['verde-10', 'rosu-10', 'duba-9'], ['ghinda-7', 'duba-8', 'verde-8']] });
  s = Septic.apply(Septic.apply(s, card('verde-10')), card('ghinda-7'));
  assert.deepEqual(Septic.legalMoves(s, 0), [{ type: 'stop' }, card('rosu-10')]);
  const stopped = Septic.apply(s, { type: 'stop' });
  assert.deepEqual(stopped.points, [0, 1]);
  assert.equal(stopped.turn, 1);
  const on = Septic.apply(Septic.apply(s, card('rosu-10')), card('duba-8'));
  assert.deepEqual(on.points, [2, 0], 'all the cards on the table');
  // Winning already: the trick is simply over.
  const won = Septic.apply(Septic.apply(septic({ hands: [['verde-10', 'rosu-10'], ['duba-8', 'verde-8']] }), card('verde-10')), card('duba-8'));
  assert.deepEqual(won.points, [1, 0]);
});

test('Șeptic: hands are filled up to four, the winner first', () => {
  const s = Septic.apply(Septic.apply(septic({ hands: [['verde-9', 'a-8', 'b-8', 'c-8'], ['duba-9', 'd-8', 'e-8', 'f-8']], stock: ['rosu-as', 'rosu-10'] }), card('verde-9')), card('duba-9'));
  assert.ok(s.hands[1].includes('rosu-as') && s.hands[0].includes('rosu-10'));
});

// ---- 66
const sase = (change) => ({ ...Sase.create(), turn: 0, trump: 'rosu', up: 'rosu-as', stock: ['duba-9', 'duba-2', 'duba-3', 'rosu-as'], ...change });

test('66: anything goes while there is a pack, then suit, higher, trump', () => {
  const trick = [{ seat: 1, card: 'verde-3' }];
  assert.deepEqual(Sase.playable(['verde-as', 'duba-9'], trick, 'rosu', false), ['verde-as', 'duba-9']);
  assert.deepEqual(Sase.playable(['verde-as', 'verde-2', 'duba-9'], trick, 'rosu', true), ['verde-as']);
  assert.deepEqual(Sase.playable(['verde-2', 'duba-9'], trick, 'rosu', true), ['verde-2']);
  assert.deepEqual(Sase.playable(['rosu-9', 'duba-9'], trick, 'rosu', true), ['rosu-9']);
});

test('66: the nine of trumps is swapped only after a trick, and before closing', () => {
  const hands = [['rosu-9', 'verde-as'], ['duba-as', 'duba-10']];
  const types = (s) => Sase.legalMoves(s, 0).map((m) => m.type);
  assert.ok(!types(sase({ hands })).includes('swap'));
  const s = sase({ hands, taken: [1, 0] });
  assert.ok(types(s).includes('swap'));
  const after = Sase.apply(s, { type: 'swap' });
  assert.deepEqual(after.hands[0], ['verde-as', 'rosu-as']);
  assert.equal(after.up, 'rosu-9');
  assert.equal(after.stock.at(-1), 'rosu-9');
  assert.ok(!types({ ...s, closed: { seat: 0, taken: 0 } }).includes('swap'));
});

test('66: a pair counts only from the first trick on', () => {
  const s = sase({ hands: [['verde-4', 'verde-3', 'duba-as'], ['ghinda-9', 'ghinda-2', 'ghinda-3']] });
  const led = Sase.apply(s, card('verde-4'));
  assert.deepEqual(led.points, [0, 0]);
  assert.deepEqual(Sase.apply(led, card('ghinda-9')).points, [24, 0]);
});

test('66: reaching 66 ends the round at once', () => {
  const s = Sase.apply(sase({ hands: [['rosu-4', 'rosu-3'], ['duba-as', 'duba-10']], points: [30, 40], taken: [2, 2] }), card('rosu-4'));
  assert.equal(s.phase, 'summary');
  assert.deepEqual(s.score, [1, 0]);
});

test('66: one, two or three points, and a closing that fails', () => {
  const end = (change) => Sase.apply(sase({ hands: [['rosu-4', 'rosu-3'], ['duba-as']], points: [30, 40], taken: [2, 2], ...change }), card('rosu-4')).score[0];
  assert.equal(end({}), 1);
  assert.equal(end({ points: [30, 32] }), 2);
  assert.equal(end({ points: [30, 0], taken: [2, 0] }), 3);
  const failed = (taken) => {
    const s = sase({ hands: [['verde-9'], ['verde-as']], points: [30, 20], taken: [2, 1], closed: { seat: 0, taken } });
    return Sase.apply(Sase.apply(s, card('verde-9')), card('verde-as')).score;
  };
  assert.deepEqual(failed(1), [0, 2]);
  assert.deepEqual(failed(0), [0, 3]);
});

// ---- the computer
test('a cut only changes who gets what, and a knock changes nothing', () => {
  for (const { Rules, deck } of Object.values(KINDS)) {
    for (let seed = 1; seed < 40; seed++) {
      const fresh = Rules.create({}, seed);
      assert.equal(fresh.cut, null);
      assert.deepEqual({ ...Rules.cut(fresh, 0), cut: null }, fresh);
      const cut = Rules.cut(fresh, 7);
      const all = (s) => [...s.hands.flat(), ...(s.stock ?? []), ...(s.pile ?? []).map((p) => p.card), ...(s.card ? [s.card] : [])].sort();
      assert.deepEqual(all(cut), [...deck].sort());
      assert.deepEqual([cut.turn, cut.dealer, cut.phase, cut.cut], [fresh.turn, fresh.dealer, fresh.phase, 7]);
      assert.notDeepEqual([cut.hands, cut.stock], [fresh.hands, fresh.stock]);
    }
  }
});

test('Șeptic in three: thirty cards, and the two eights left cut like sevens', () => {
  assert.equal(Septic.DECK_30.length, 30);
  assert.ok(Septic.cuts('rosu-8', [{ card: 'verde-as' }], 3) && !Septic.cuts('rosu-8', [{ card: 'verde-as' }], 4));
  for (let seed = 0; seed < 12; seed++) {
    const random = createRandom(seed);
    run(Septic, { players: 3, target: 1 }, seed, (s, seat) => playSeptic(Septic.view(s, seat), profile('hans', 'mediu'), random));
  }
});

test('a pack that is only gathered up is whole, differs by where it is cut, and nobody is told about it', () => {
  for (const [id, options] of [['cruce', {}], ['septic', { players: 3 }], ['septic', { players: 4 }], ['saizecisase', {}]]) {
    const { Rules } = KINDS[id];
    const random = createRandom(5);
    let state = Rules.create({ ...options, gathered: true }, 77);
    const size = state.hands.flat().length + state.stock.length;
    for (let round = 0; round < 4 && state.phase !== 'over'; round++) {
      while (state.phase !== 'summary') { const moves = Rules.legalMoves(state, state.turn); state = Rules.apply(state, moves[Math.floor(random() * moves.length)]); }
      if (state.winner !== null) break;
      state = Rules.apply(state, { type: 'next' });
      const [knocked, cut] = [Rules.cut(state, 0), Rules.cut(state, 9)];
      for (const one of [knocked, cut]) assert.equal(new Set([...one.hands.flat(), ...one.stock]).size, size, id);
      assert.notDeepEqual(knocked.hands, cut.hands);
      assert.equal(Rules.view(cut, 0).heap, undefined);
      state = cut;
    }
  }
});

test('66 in four: teams, no pack, and the dealer has the card that was turned up', () => {
  const s = Sase.create({ players: 4 }, 5);
  assert.deepEqual(s.hands.map((h) => h.length), [6, 6, 6, 6]);
  assert.ok(s.hands[s.dealer].includes(s.up));
  assert.equal(s.stock.length, 0);
  assert.equal(s.points.length, 2);
  assert.ok(Sase.legalMoves(s, s.turn).every((m) => m.type === 'card'), 'nothing to swap or close');
});

test('66 in three: when whoever closed fails, both the others gain', () => {
  let s = Sase.create({ players: 3 }, 2);
  s = { ...s, turn: 0, trump: 'rosu', closed: { seat: 0, taken: 1 }, points: [20, 10, 12], taken: [1, 1, 1], stock: [], hands: [['duba-9'], ['duba-as'], ['duba-2']] };
  for (const c of ['duba-9', 'duba-as', 'duba-2']) s = Sase.apply(s, { type: 'card', card: c });
  assert.deepEqual(s.summary.change, [0, 2, 2]);
  assert.equal(s.summary.how, 'failed');
});
