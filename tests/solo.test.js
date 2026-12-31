// The four games where everybody plays for themselves, and what's won.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK_32 } from '../js/deck.js';
import { createRandom } from '../js/random.js';
import * as American from '../js/games/american.js';
import * as Bank from '../js/games/douazecisiunu.js';
import * as Lies from '../js/games/minti.js';
import * as Popa from '../js/games/popa.js';
import { profile, IDS } from '../js/ai/characters.js';
import { chooseMove as lie, trust } from '../js/ai/minti.js';
import { KINDS } from '../js/kinds.js';
import { packUp, unpack } from '../js/progress.js';

const some = (list, random) => list[Math.floor(random() * list.length)];
function run(Rules, options, seed, pick, check = () => {}) {
  let state = Rules.create(options, seed);
  for (let i = 0; i < 60000; i++) {
    if (state.phase === 'over') return state;
    check(state);
    state = Rules.apply(state, state.phase === 'summary' ? { type: 'next' } : pick(state, state.turn));
  }
  throw new Error(`seed ${seed} never ends`);
}
const anyOptions = (Rules, random) => Object.fromEntries(Object.entries(Rules.OPTIONS).map(([key, values]) => [key, some(values, random)]));
const same = (cards, deck) => assert.deepEqual([...cards].sort(), [...deck].sort());

test('Șeptic american: 500 random games end and lose no card', () => {
  for (let seed = 0; seed < 500; seed++) {
    const random = createRandom(seed);
    const end = run(American, anyOptions(American, random), seed, (s, seat) => some(American.legalMoves(s, seat), random), (s) => same([...s.hands.flat(), ...s.stock, ...s.pile.map((p) => p.card)], DECK_32));
    assert.ok(end.score[end.winner] >= end.options.target);
  }
});
test('Șeptic american: suit, rank or a seven, and a seven asks for a suit', () => {
  const s = { ...American.create({ players: 2 }), pile: [{ seat: 1, card: 'verde-9' }], suit: 'verde', turn: 0, hands: [['verde-as', 'duba-9', 'rosu-7', 'rosu-4'], ['duba-2', 'duba-3']] };
  assert.deepEqual(American.legalMoves(s, 0).filter((m) => m.card).map((m) => m.card), ['verde-as', 'duba-9', 'rosu-7']);
  const seven = American.apply(s, { type: 'card', card: 'rosu-7' });
  assert.equal(seven.turn, 0);
  const asked = American.apply(seven, { type: 'suit', suit: 'duba' });
  assert.equal(asked.turn, 1);
  assert.deepEqual(American.legalMoves(asked, 1).filter((m) => m.card).length, 2);
});
test('Șeptic american: the first one out gets a kernel for each card left', () => {
  const s = { ...American.create({ players: 3 }), pile: [{ seat: 1, card: 'verde-9' }], suit: 'verde', turn: 0, hands: [['verde-as'], ['duba-2', 'duba-3'], ['duba-4']] };
  assert.deepEqual(American.apply(s, { type: 'card', card: 'verde-as' }).score, [3, 0, 0]);
});

test('21: 500 random games end, and no purse goes below nothing', () => {
  for (let seed = 0; seed < 500; seed++) {
    const random = createRandom(seed);
    run(Bank, anyOptions(Bank, random), seed, (s, seat) => some(Bank.legalMoves(s, seat), random), (s) => {
      assert.ok(s.purse.every((p) => p >= 0));
      if (s.phase === 'play') same([...s.hands.flat(), ...s.stock], DECK_32);
    });
  }
});
test('21: level goes to the bank, two aces pay double, too much loses', () => {
  const play = (mine, bank) => {
    const s = { ...Bank.create({ players: 2 }), phase: 'play', bank: 1, turn: 1, bets: [3, null], done: [true, false], hands: [mine, bank], purse: [20, 20] };
    return Bank.apply(s, { type: 'stop' }).summary.change;
  };
  assert.deepEqual(play(['verde-10', 'rosu-8'], ['duba-10', 'duba-8']), [-3, 3]);
  assert.deepEqual(play(['verde-10', 'rosu-9'], ['duba-10', 'duba-8']), [3, -3]);
  assert.deepEqual(play(['verde-as', 'rosu-as'], ['duba-10', 'duba-9']), [6, -6]);
  assert.deepEqual(play(['verde-10', 'rosu-9', 'rosu-8'], ['duba-10', 'duba-8']), [-3, 3]);
});
test('21: only the first card of the bank can be seen', () => {
  let s = Bank.create({ players: 4 }, 5);
  while (s.phase === 'bet') s = Bank.apply(s, { type: 'bet', value: 1 });
  const v = Bank.view(s, s.turn);
  assert.equal(v.shown[s.bank].filter(Boolean).length, 1);
  assert.ok(!('hands' in v) && !('stock' in v));
});

test('Minți!: 500 random games end, and count right', () => {
  for (let seed = 0; seed < 500; seed++) {
    const random = createRandom(seed);
    run(Lies, anyOptions(Lies, random), seed, (s, seat) => some(Lies.legalMoves(s, seat), random), (s) => assert.ok(s.purse.every((p) => p >= 0)));
  }
});
test('Minți!: a lie found out costs the claim, a false alarm costs double', () => {
  const s = { ...Lies.create({ players: 2 }), turn: 0, claimer: 0, card: 'verde-9', claim: null, next: 1 };
  const claimed = (rank) => Lies.apply(s, { type: 'claim', rank });
  assert.deepEqual(Lies.apply(claimed('as'), { type: 'accuse' }).purse, [14, 26]);
  assert.deepEqual(Lies.apply(claimed('9'), { type: 'accuse' }).purse, [22, 18]);
  const believed = Lies.apply(claimed('as'), { type: 'believe' });
  assert.deepEqual(believed.purse, [26, 20]);
  assert.equal(believed.fooled[0], 1);
});
test('Minți!: a hidden card stays hidden, and so does a lie that worked', () => {
  let s = Lies.create({ players: 3 }, 8);
  const { card, turn } = s;
  s = Lies.apply(s, { type: 'claim', rank: 'as' });
  const other = (turn + 1) % 3;
  assert.ok(!JSON.stringify(Lies.view(s, other)).includes(card));
  s = Lies.apply(Lies.apply(s, { type: 'believe' }), { type: 'believe' });
  const text = JSON.stringify(Lies.view(s, other));
  assert.ok(!text.includes(`"${card}"`) && !text.includes('fooled'));
});
test('Minți!: nobody believes in a fifth ace', () => {
  const v = { claimer: 1, claim: 'as', log: [], known: ['verde-as', 'rosu-as', 'duba-as', 'ghinda-as'] };
  assert.equal(trust(v, profile('ileana', 'greu')), 0);
});
test('Minți!: no simple way of playing wins more than 40% at a table of four', () => {
  const rank = (v) => v.hand[0].split('-')[1];
  const ways = {
    'always the truth': (v) => (v.claim === null ? { type: 'claim', rank: rank(v) } : null),
    'always an ace': (v) => (v.claim === null ? { type: 'claim', rank: 'as' } : null),
    'always "Minți!"': (v) => (v.claim === null ? null : { type: 'accuse' }),
    'always believing': (v) => (v.claim === null ? null : { type: 'believe' }),
  };
  for (const [name, way] of Object.entries(ways)) {
    let won = 0;
    for (let seed = 0; seed < 300; seed++) {
      const random = createRandom(seed);
      const ids = IDS.slice(seed % 3, (seed % 3) + 4);
      const end = run(Lies, {}, seed, (s, seat) => { const v = Lies.view(s, seat); return (seat === 1 && way(v)) || lie(v, profile(ids[seat], 'mediu'), random); });
      if (end.winner === 1) won++;
    }
    assert.ok(won / 300 <= 0.4, `${name}: ${won} of 300`);
  }
});

test('Popa: 17 cards, one Popa, and every random game ends', () => {
  assert.equal(new Set(Popa.DECK).size, 17);
  for (let seed = 0; seed < 300; seed++) {
    const random = createRandom(seed);
    const end = run(Popa, anyOptions(Popa, random), seed, (s) => {
      if (s.phase === 'knock' || random() < 0.03) { const seat = some([0, 1, 2, 3].filter((i) => !s.knocks.includes(i)), random); return { type: 'knock', seat }; }
      return some(Popa.legalMoves(s, s.turn).filter((m) => m.type === 'card'), random);
    }, (s) => same(s.hands.flat(), Popa.DECK));
    assert.ok(end.score[end.loser] >= end.options.target);
  }
});
test('Popa: the last to knock gets a letter, and so does whoever holds Popa', () => {
  const hands = [['a-as', 'b-as', 'c-as', 'd-as'], ['popa', 'a-3', 'b-3', 'a-2'], ['c-3', 'd-3', 'b-2', 'c-2'], ['d-2', 'a-4', 'b-4', 'c-4', 'd-4']];
  const knocks = (...seats) => seats.reduce((s, seat) => Popa.apply(s, { type: 'knock', seat }), { ...Popa.create(), hands, turn: 3 });
  assert.deepEqual(knocks(0, 1, 2).score, [0, 1, 0, 1]);
  assert.deepEqual(knocks(0, 2, 3).score, [0, 2, 0, 0]);
  assert.deepEqual(knocks(1).score, [0, 1, 0, 0], 'without four alike');
});
test('Popa without a clock: lots decide at once', () => {
  const hands = [['a-as', 'b-as', 'c-as', 'd-as'], ['popa', 'a-3', 'b-3', 'a-2'], ['c-3', 'd-3', 'b-2', 'c-2'], ['d-2', 'a-4', 'b-4', 'c-4', 'd-4']];
  const s = Popa.apply({ ...Popa.create({ pace: 'tihnit' }), hands }, { type: 'knock', seat: 0 });
  assert.equal(s.phase, 'summary');
  assert.notEqual(s.summary.last, 0);
});

test('the computer plays all of them by the rules', () => {
  for (const id of ['american', 'douazecisiunu', 'minti']) {
    const { Rules, chooseMove } = KINDS[id];
    for (let seed = 0; seed < 20; seed++) {
      const random = createRandom(seed);
      run(Rules, anyOptions(Rules, random), seed, (s, seat) => chooseMove(Rules.view(s, seat), profile(IDS[seat], ['usor', 'mediu', 'greu'][seed % 3]), random));
    }
  }
});

test('a file is only taken back if it is one of ours', () => {
  assert.ok(unpack(packUp()));
  for (const text of ['', '{}', '[]', '{"app":"ghinda"}', '{"app":"ghinda","data":{"wins.v1":5}}', 'null']) assert.equal(unpack(text), null, text);
});

test('Șeptic american: a two makes the next one take two, and another two makes it four', () => {
  const start = { ...American.create({ players: 3, twosDraw: true }), pile: [{ seat: 2, card: 'verde-9' }], suit: 'verde', turn: 0, hands: [['verde-2', 'rosu-9'], ['duba-2', 'verde-as'], ['rosu-as', 'rosu-3']] };
  const one = American.apply(start, { type: 'card', card: 'verde-2' });
  assert.deepEqual([one.owed, one.turn], [2, 1]);
  assert.deepEqual(American.legalMoves(one, 1), [{ type: 'card', card: 'duba-2' }, { type: 'draw' }]);
  const two = American.apply(one, { type: 'card', card: 'duba-2' });
  assert.equal(two.owed, 4);
  const taken = American.apply(two, { type: 'draw' });
  assert.deepEqual([taken.hands[2].length, taken.owed, taken.turn], [6, 0, 0]);
  assert.equal(American.apply({ ...start, options: { ...start.options, twosDraw: false } }, { type: 'card', card: 'verde-2' }).owed, 0);
});

test('Șeptic american: with the house rule an ace skips somebody, and with two it comes back to be covered', () => {
  const play = (players) => American.apply({ ...American.create({ players, aceSkips: true }), pile: [{ seat: 1, card: 'verde-9' }], suit: 'verde', turn: 0, hands: Array.from({ length: players }, (_, i) => (i ? ['duba-2', 'duba-3'] : ['verde-as', 'rosu-3'])) }, { type: 'card', card: 'verde-as' });
  assert.equal(play(3).turn, 2);
  assert.equal(play(2).turn, 0);
});

test('Șeptic american: with the house rule, whoever does not say "ultima" takes a card', () => {
  const start = { ...American.create({ players: 2, sayLast: true }, 3), turn: 0, suit: 'verde', pile: [{ seat: 1, card: 'verde-9' }], hands: [['verde-8', 'rosu-3'], ['duba-as', 'duba-10', 'duba-8']] };
  const forgot = American.apply(start, { type: 'card', card: 'verde-8' });
  assert.equal(forgot.hands[0].length, 2);
  assert.equal(forgot.forgot, 0);
  const said = American.apply(start, { type: 'last' });
  assert.equal(said.turn, 0);
  assert.ok(!American.legalMoves(said, 0).some((m) => m.type === 'last'));
  const after = American.apply(said, { type: 'card', card: 'verde-8' });
  assert.equal(after.hands[0].length, 1);
  assert.equal(after.forgot, null);
  assert.equal(after.said, false);
  assert.ok(!American.legalMoves({ ...start, options: { ...start.options, sayLast: false } }, 0).some((m) => m.type === 'last'));
});

test('Șeptic american: with the house rule, cards of one rank go down in the same turn', () => {
  const options = { players: 3, sameRank: true, twosDraw: true, aceSkips: true, sayLast: true };
  const start = { ...American.create(options, 3), turn: 0, suit: 'verde', pile: [{ seat: 2, card: 'verde-9' }], hands: [['verde-10', 'rosu-10', 'duba-10', 'rosu-3'], ['duba-as', 'duba-8'], ['duba-3', 'duba-9']] };
  const one = American.apply(start, { type: 'card', card: 'verde-10' });
  assert.equal(one.turn, 0);
  assert.deepEqual(American.legalMoves(one, 0), [{ type: 'card', card: 'rosu-10' }, { type: 'card', card: 'duba-10' }, { type: 'stop' }]);
  const stopped = American.apply(one, { type: 'stop' });
  assert.equal(stopped.turn, 1);
  assert.equal(stopped.suit, 'verde');
  // All three, and "ultima" said before the last of them.
  const two = American.apply(one, { type: 'card', card: 'rosu-10' });
  const all = American.apply(American.apply(two, { type: 'last' }), { type: 'card', card: 'duba-10' });
  assert.deepEqual([all.turn, all.suit, all.hands[0].length, all.forgot, all.more, all.run], [1, 'duba', 1, null, null, 0]);
  const play = (hand, card, next) => American.apply(American.apply({ ...start, hands: [hand, ...start.hands.slice(1)] }, { type: 'card', card }), { type: 'card', card: next });
  assert.equal(play(['verde-2', 'rosu-2', 'duba-3', 'duba-4'], 'verde-2', 'rosu-2').owed, 4);
  assert.equal(play(['verde-as', 'rosu-as', 'duba-3', 'duba-4'], 'verde-as', 'rosu-as').turn, 0); // both others sit out
  assert.equal(play(['verde-7', 'rosu-7', 'duba-3', 'duba-4'], 'verde-7', 'rosu-7').choosing, true);
  assert.equal(play(['verde-2', 'rosu-2'], 'verde-2', 'rosu-2').phase, 'summary');
  assert.equal(American.apply({ ...start, options: { ...start.options, sameRank: false } }, { type: 'card', card: 'verde-10' }).turn, 1);
});

test('near ties go by what they like, clear ones never do', async () => {
  const { settle } = await import('../js/ai/temper.js');
  const look = (i) => [{ high: 0, rich: 0, lead: true }, { high: 1, rich: 1, lead: true, trump: true }][i];
  const pick = (id, worth) => settle(worth, { id, note: {} }, 0.2, look);
  assert.equal(pick('florea', [1, 0.95]), 1);
  assert.equal(pick('vasile', [0.95, 1]), 0);
  assert.equal(pick('hans', [0.95, 1]), 1);
  for (const id of ['florea', 'vasile', 'patru', 'ileana', 'hans', 'aron']) { assert.equal(pick(id, [1, 0.5]), 0); assert.equal(pick(id, [0.5, 1]), 1); }
});
test('a forced card comes sooner than a hard choice, and moods stay small', async () => {
  const { IDS: all, moodOf, thinking } = await import('../js/ai/characters.js');
  for (const id of all) {
    assert.ok(thinking(id, null, 0.5) < thinking(id, 1, 0.5));
    assert.equal(moodOf(id, { lost: 1 }), 0);
    assert.ok(Math.abs(moodOf(id, { lost: 9, glasses: 9 })) <= 0.3);
  }
});

test('american: until one is left, those who are out are passed over and get what is due', () => {
  const options = { players: 4, toTheEnd: true, aceSkips: true, twosDraw: true, target: 15 };
  const start = { ...American.create(options, 3), turn: 0, suit: 'verde', pile: [{ seat: 3, card: 'verde-9' }], hands: [['verde-8'], ['verde-10', 'rosu-3'], ['duba-as', 'duba-10', 'duba-8'], ['verde-3']] };
  const play = (state, card) => American.apply(state, { type: 'card', card });
  const one = play(start, 'verde-8');
  assert.deepEqual([one.phase, one.out, one.pot, one.turn], ['play', [0], 6, 1]);
  assert.deepEqual(American.legalMoves(one, 0), []);
  const two = play({ ...one, turn: 3 }, 'verde-3');
  assert.deepEqual([two.out, two.turn], [[0, 3], 1]); // over the player who's out
  // An ace as the last card still makes one wait, if somebody else can play.
  const ace = play({ ...start, hands: [['verde-as'], ...start.hands.slice(1)] }, 'verde-as');
  assert.equal(ace.turn, 2);
  const last = play({ ...two, hands: [[], ['verde-10'], ['duba-as'], []] }, 'verde-10');
  assert.equal(last.phase, 'summary');
  assert.deepEqual(last.summary, { change: [6, 1, 0, 2], winner: 0, order: [0, 3, 1, 2] });
  assert.equal(play({ ...start, options: { ...options, toTheEnd: false } }, 'verde-8').phase, 'summary');
});

test('american: whole games until one is left always end, with everybody in their place', () => {
  for (const players of [2, 3, 4]) for (let seed = 1; seed <= 12; seed++) {
    let state = American.create({ players, toTheEnd: true, sameRank: seed % 2 === 0, sayLast: seed % 3 === 0, drawUntil: seed % 4 !== 0, target: 10 }, seed);
    const random = createRandom(seed);
    let steps = 0;
    while (state.phase !== 'over') {
      assert.ok(++steps < 6000, `${players} players, seed ${seed}`);
      const moves = American.legalMoves(state, state.turn);
      // Whoever never says it's their last never finishes.
      const good = moves.at(-1).type === 'last' ? moves.slice(-1) : moves.filter((m) => m.type === 'card');
      state = American.apply(state, some(good.length ? good : moves, random));
      if (state.phase === 'play' && !state.choosing) assert.ok(!state.out.includes(state.turn)); // out with a seven, they still ask for a suit
      if (state.phase === 'summary' && players > 2) assert.deepEqual([...state.summary.order].sort(), [...Array(players).keys()]);
    }
  }
});

test('american: they also play a round until one is left', () => {
  let state = American.create({ players: 4, toTheEnd: true }, 5);
  const random = createRandom(8);
  for (let i = 0; i < 400 && state.phase === 'play'; i++) state = American.apply(state, KINDS.american.chooseMove(American.view(state, state.turn), profile(IDS[state.turn], 'mediu'), random));
  assert.equal(state.phase, 'summary');
});
