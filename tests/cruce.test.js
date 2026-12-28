import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK_24, DECK_32, pointsOf } from '../js/deck.js';
import { createRandom } from '../js/random.js';
import * as Cruce from '../js/games/cruce.js';
import { chooseMove } from '../js/ai/cruce.js';
import { IDS, LEVELS, profile } from '../js/ai/characters.js';

const some = (list, random) => list[Math.floor(random() * list.length)];
const base = (change = {}) => ({ ...Cruce.create(), phase: 'play', seen: 6, turn: 0, bidder: 0, bid: 1, trump: 'rosu', ...change });

// Plays one game, asking pick(state, seat) for each move.
function play(options, seed, pick, check = () => {}) {
  let state = Cruce.create(options, seed);
  for (let i = 0; i < 20000; i++) {
    if (state.phase === 'over') return state;
    check(state);
    const seat = state.turn;
    state = Cruce.apply(state, state.phase === 'summary' ? { type: 'next' } : pick(state, seat));
  }
  throw new Error(`seed ${seed} never ends`);
}

test('the pack: 32 cards, 24 of them for Cruce, 120 points', () => {
  assert.equal(new Set(DECK_32).size, 32);
  assert.equal(DECK_24.length, 24);
  assert.equal(DECK_24.reduce((sum, card) => sum + pointsOf(card), 0), 120);
  assert.equal(Cruce.TOTAL, 120);
});

test('1000 random games end, lose no card, and count 120 points besides the calls', () => {
  for (let seed = 0; seed < 1000; seed++) {
    const random = createRandom(seed);
    const options = Object.fromEntries(Object.entries(Cruce.OPTIONS).map(([name, values]) => [name, some(values, random)]));
    const end = play(options, seed, (s, seat) => {
      const moves = Cruce.legalMoves(s, seat);
      // Wild bids would sink both teams for ever.
      return s.phase === 'bid' ? moves[random() < 0.6 ? 0 : 1] ?? moves[0] : some(moves, random);
    }, (s) => {
      const cards = [...s.hands.flat(), ...s.stock, ...s.trick.map((p) => p.card), ...s.tricks.flatMap((t) => t.cards.map((p) => p.card))];
      assert.equal(new Set(cards).size, 24);
      assert.equal(cards.length, 24);
      if (s.phase !== 'summary') return;
      const calls = s.calls.reduce((sum, c) => sum + c.points, 0);
      assert.equal(s.points.reduce((a, b) => a + b), 120 + calls);
      assert.ok(calls <= 100);
    });
    const [first, second] = [...end.score].sort((a, b) => b - a);
    assert.ok(end.score[end.winner] === first && first > second);
    assert.ok(end.score[end.winner] >= end.options.target);
    if (end.options.leadByTwo) assert.ok(first - second >= 2);
  }
});

test('the same seed deals the same cards', () => {
  assert.deepEqual(Cruce.create({}, 42), Cruce.create({}, 42));
  assert.notDeepEqual(Cruce.create({}, 42).hands, Cruce.create({}, 43).hands);
});

test('you follow the suit, else play a trump, else anything', () => {
  const trick = [{ seat: 3, card: 'verde-10' }];
  assert.deepEqual(Cruce.playable(['verde-9', 'verde-as', 'rosu-as'], trick, 'rosu'), ['verde-9', 'verde-as']);
  assert.deepEqual(Cruce.playable(['duba-9', 'rosu-9'], trick, 'rosu'), ['rosu-9']);
  assert.deepEqual(Cruce.playable(['duba-9', 'ghinda-9'], trick, 'rosu'), ['duba-9', 'ghinda-9']);
});

test('with "musai să bați", a higher card has to be played when there is one', () => {
  const trick = [{ seat: 3, card: 'verde-10' }];
  assert.deepEqual(Cruce.playable(['verde-9', 'verde-as'], trick, 'rosu', true), ['verde-as']);
  assert.deepEqual(Cruce.playable(['verde-9', 'verde-2'], trick, 'rosu', true), ['verde-9', 'verde-2']);
  const cut = [...trick, { seat: 0, card: 'rosu-3' }];
  assert.deepEqual(Cruce.playable(['rosu-2', 'rosu-4'], cut, 'rosu', true), ['rosu-4']);
  // Already cut: following with a high card can't win, so any will do.
  assert.deepEqual(Cruce.playable(['verde-9', 'verde-as'], cut, 'rosu', true), ['verde-9', 'verde-as']);
});

test('the smallest trump takes an ace, and a card of another suit takes nothing', () => {
  const win = (...cards) => Cruce.winning(cards.map((card, seat) => ({ seat, card })), 'rosu').seat;
  assert.equal(win('verde-as', 'verde-10', 'rosu-9', 'verde-4'), 2);
  assert.equal(win('verde-9', 'duba-as', 'ghinda-as', 'verde-2'), 3);
  assert.equal(win('verde-10', 'verde-as', 'verde-4', 'verde-3'), 1);
});

test('the first card of the bidder sets the trump', () => {
  const s = base({ trump: null, hands: [['duba-9', 'verde-as'], ['verde-9'], ['rosu-9'], ['duba-2']] });
  assert.equal(Cruce.apply(s, { type: 'card', card: 'duba-9' }).trump, 'duba');
});

test('a pair counts 20, or 40 in trumps, only when leading', () => {
  const hands = [['verde-4', 'verde-3', 'rosu-4', 'rosu-3'], ['duba-9'], ['duba-2'], ['duba-3']];
  const lead = (card, change) => Cruce.apply(base({ hands, ...change }), { type: 'card', card });
  assert.deepEqual(lead('verde-3').points, [20, 0]);
  assert.deepEqual(lead('rosu-4').points, [40, 0]);
  assert.deepEqual(lead('verde-4', { trump: null }).points, [40, 0], 'the first card makes its own suit trumps');
  const later = { trick: [{ seat: 3, card: 'verde-9' }] };
  assert.deepEqual(lead('verde-4', later).points, [0, 0]);
  assert.deepEqual(lead('verde-4', { ...later, options: { ...Cruce.DEFAULTS, callOn: 'any' } }).points, [20, 0]);
});

test('a kept bid scores everything made, a missed one costs the bid', () => {
  const score = (points, bid) => Cruce.scoreDeal({ points, bidder: 2, bid }).change;
  assert.deepEqual(score([66, 54], 2), [2, 1]);
  assert.deepEqual(score([140, 20], 2), [4, 0], 'more than was bid');
  assert.deepEqual(score([65, 55], 2), [-2, 1]);
  assert.deepEqual(score([20, 100], 1), [-1, 3]);
});

test('bidding: once each, always higher, and dealt again when all pass', () => {
  let s = Cruce.create({}, 5);
  const first = (s.dealer + 1) % 4;
  assert.equal(s.turn, first);
  s = Cruce.apply(s, { type: 'bid', value: 2 });
  assert.throws(() => Cruce.apply(s, { type: 'bid', value: 2 }));
  assert.throws(() => Cruce.apply(s, { type: 'bid', value: 5 }));
  s = [0, 3, 0].reduce((state, value) => Cruce.apply(state, { type: 'bid', value }), s);
  assert.equal(s.phase, 'play');
  assert.equal(s.turn, (first + 2) % 4);
  let p = Cruce.create({}, 5);
  for (let i = 0; i < 4; i++) p = Cruce.apply(p, { type: 'bid', value: 0 });
  assert.equal(p.phase, 'bid');
  assert.equal(p.dealer, first);
  assert.equal(p.dealNo, 1);
});

test('nobody sees the cards of the others, or the seed', () => {
  for (const bidAfter of [6, 3]) {
    const s = Cruce.create({ bidAfter }, 9);
    for (let seat = 0; seat < 4; seat++) {
      const v = Cruce.view(s, seat);
      assert.equal(v.hand.length, bidAfter);
      const text = JSON.stringify(v);
      s.hands.forEach((hand, i) => hand.forEach((card, k) => assert.equal(text.includes(`"${card}"`), i === seat && k < bidAfter)));
      assert.ok(!('seed' in v) && !('hands' in v));
    }
  }
});

const player = (level, id, random) => { const p = profile(id, level); return (s, seat) => chooseMove(Cruce.view(s, seat), p, random); };

test('the computer plays whole games by the rules, whatever the options', () => {
  for (let seed = 0; seed < 24; seed++) {
    const random = createRandom(seed);
    const options = Object.fromEntries(Object.entries(Cruce.OPTIONS).map(([name, values]) => [name, some(values, random)]));
    const seats = [0, 1, 2, 3].map((i) => player(Object.keys(LEVELS)[seed % 3 && 1], IDS[i % IDS.length], random));
    play(options, seed, (s, seat) => seats[seat](s, seat));
  }
});

// ---- two or three, each for themselves
test('in two: draw after each trick, the winner first, and any card goes while there is a pack', () => {
  const s = { ...Cruce.create({ players: 2 }), phase: 'play', seen: 6, turn: 0, bidder: 0, bid: 1, trump: 'rosu', hands: [['verde-9'], ['verde-as', 'duba-9']], stock: ['ghinda-as', 'ghinda-9'] };
  const led = Cruce.apply(s, { type: 'card', card: 'verde-9' });
  assert.equal(Cruce.legalMoves(led, 1).length, 2, 'no need to answer the suit');
  const taken = Cruce.apply(led, { type: 'card', card: 'verde-as' });
  assert.deepEqual(taken.hands, [['ghinda-9'], ['duba-9', 'ghinda-as']]);
  assert.equal(taken.turn, 1);
  assert.equal(Cruce.legalMoves({ ...led, stock: [] }, 1).length, 1, 'with the pack gone, the suit has to be answered');
});
test('in three: eight cards each, and everybody scores alone', () => {
  const s = Cruce.create({ players: 3 }, 4);
  assert.deepEqual([s.hands.map((h) => h.length), s.points, s.stock], [[8, 8, 8], [0, 0, 0], []]);
  assert.deepEqual(Cruce.scoreDeal({ points: [30, 70, 40], bidder: 2, bid: 2 }).change, [0, 2, -2]);
});
test('in two and three the computer sees only its own cards, and plays by the rules', () => {
  for (const players of [2, 3]) {
    const start = Cruce.create({ players }, 9);
    const text = JSON.stringify(Cruce.view(start, 0));
    [...start.hands.slice(1).flat(), ...start.stock].forEach((card) => assert.ok(!text.includes(`"${card}"`)));
    for (let seed = 0; seed < 3; seed++) {
      const random = createRandom(seed + 7);
      const one = player('usor', 'vasile', random);
      play({ players, bidAfter: seed ? 6 : 3 }, seed, one);
    }
  }
});

test('the trump from the snow: a card that was not seen, shown to all', () => {
  let s = Cruce.create({ onSnow: true }, 4);
  assert.equal(Cruce.view(s, s.turn).hand.length, 3);
  while (!s.picking) s = Cruce.apply(s, { type: 'bid', value: s.bid ? 0 : 1 });
  const who = s.turn;
  const card = s.hands[who][4];
  const v = Cruce.view(s, who);
  assert.ok(!JSON.stringify(v).includes(`"${card}"`));
  const snow = Cruce.apply(s, { type: 'snow', value: 1 });
  assert.equal(snow.trump, card.split('-')[0]);
  assert.equal(snow.hands[who].length, 6);
  assert.equal(snow.turn, who);
  assert.equal(Cruce.apply(s, { type: 'look' }).trump, null);
});

test('a poor hand can ask for another deal, worth twice as much', () => {
  assert.ok(Cruce.hopeless(['duba-9', 'verde-9', 'rosu-9'], 6));
  assert.ok(Cruce.hopeless(['duba-9', 'verde-9', 'rosu-2', 'rosu-3', 'duba-4', 'duba-2'], 6));
  assert.ok(!Cruce.hopeless(['duba-9', 'verde-9', 'rosu-10', 'rosu-3', 'duba-4', 'duba-2'], 6));
  let s = Cruce.create({ double: true }, 4);
  s = { ...s, hands: s.hands.map((h, i) => (i === s.turn ? ['duba-9', 'verde-9', 'rosu-2', 'rosu-3', 'duba-4', 'duba-2'] : h)) };
  const again = Cruce.apply(s, { type: 'double' });
  assert.equal(again.stake, 2);
  assert.equal(again.dealer, s.dealer);
  assert.deepEqual(Cruce.scoreDeal({ points: [70, 50], bidder: 0, bid: 2, stake: 2 }).change, [4, 2]);
  assert.deepEqual(Cruce.scoreDeal({ points: [50, 70], bidder: 0, bid: 2, stake: 2 }).change, [-4, 4]);
});

test('it is played "la iber" unless the house says otherwise', () => {
  assert.equal(Cruce.DEFAULTS.mustBeat, true);
  const on = (hand, ...cards) => Cruce.playable(hand, cards.map((card, seat) => ({ seat, card })), 'rosu', true);
  assert.deepEqual(on(['duba-2', 'duba-10', 'verde-as'], 'duba-3'), ['duba-10'], 'a higher one of the suit');
  assert.deepEqual(on(['duba-2', 'duba-9'], 'duba-3'), ['duba-2', 'duba-9'], 'without one, any of the suit');
  assert.deepEqual(on(['duba-2', 'duba-as'], 'duba-3', 'rosu-9'), ['duba-2', 'duba-as'], 'after a trump, any of the suit');
});
