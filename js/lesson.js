// lesson.js
// A first round of every game, with badea Vasile across the table. Everything
// in it is settled beforehand: the cards, what everybody does, and what he says
// before each choice of the player's (T.lesson.of[game].tips, in the same order).

import { KINDS } from './kinds.js';

const card = (name) => ({ type: 'card', card: name });
const cards = (names) => names.trim().split(/\s+/);
const inFour = [null, 'florea', 'vasile', 'ileana'];
const inTwo = [null, 'vasile'];

// A round of this game with the cards laid out as they have to be.
const laid = (id, options, change) => {
  const { Rules } = KINDS[id];
  return { ...Rules.cut(Rules.create(options, 1787), 0), ...change };
};

// people; begin() -> the state; moves: everybody's, in order; whole: from the
// first card of a round to its last.
export const LESSONS = {
  cruce: {
    whole: true,
    people: inFour,
    begin: () => laid('cruce', {}),
    moves: [...[2, 0, 0, 0].map((value) => ({ type: 'bid', value })), ...cards(`
      verde-as duba-2 verde-10 verde-9
      verde-3 rosu-9 ghinda-3 verde-2
      duba-4 duba-9 duba-as rosu-2
      duba-3 ghinda-9 duba-10 rosu-4
      ghinda-4 ghinda-as rosu-3 ghinda-10
      ghinda-2 rosu-10 rosu-as verde-4`).map(card)],
  },

  // The second half of a round, level so far.
  septic: {
    people: inTwo,
    begin: () => laid('septic', { players: 2, target: 3 }, {
      hands: [cards('ghinda-7 duba-10 rosu-10 verde-8'), cards('duba-as ghinda-3 rosu-8 duba-9')],
      stock: cards('rosu-9 verde-7 rosu-2 verde-as'),
      points: [2, 2], dealer: 0, leader: 1, turn: 1,
    }),
    moves: cards(`
      duba-as ghinda-7
      duba-10 verde-7 rosu-10 ghinda-3
      verde-8 rosu-8
      duba-9 rosu-9
      rosu-2 verde-as`).map(card),
  },

  saizecisase: {
    people: inTwo,
    begin: () => laid('saizecisase', {}, {
      hands: [cards('ghinda-as ghinda-10 rosu-9 rosu-4 verde-as duba-2'), cards('ghinda-9 duba-9 verde-9 verde-2 duba-3 ghinda-2')],
      stock: cards('verde-3 duba-10 duba-as rosu-2 ghinda-4 ghinda-3 rosu-as rosu-10 verde-10 verde-4 duba-4 rosu-3'),
      up: 'rosu-3', trump: 'rosu', dealer: 1, turn: 0,
    }),
    moves: [card('ghinda-as'), card('ghinda-9'), { type: 'swap' }, card('rosu-4'), card('duba-9'), { type: 'close' }, card('verde-as'), card('verde-9')],
  },

  american: {
    people: inTwo,
    begin: () => laid('american', { players: 2, drawUntil: false, aceSkips: false, twosDraw: false }, { // the plainest rules
      hands: [cards('verde-as ghinda-10 rosu-7 duba-3 duba-2'), cards('verde-10 ghinda-4 ghinda-3 rosu-9 rosu-8')],
      stock: cards('verde-4 ghinda-as duba-as ghinda-8 verde-2 duba-10 rosu-10 rosu-4 duba-4 verde-3 rosu-3 ghinda-2 duba-9 verde-8 duba-8 rosu-2 ghinda-9 ghinda-7 duba-7 verde-7 rosu-as'),
      pile: [{ seat: 1, card: 'verde-9' }], suit: 'verde', dealer: 1, turn: 0,
    }),
    moves: [
      card('verde-as'), card('verde-10'), card('ghinda-10'), card('ghinda-4'),
      card('rosu-7'), { type: 'suit', suit: 'duba' }, { type: 'draw' },
      card('duba-3'), card('ghinda-3'), { type: 'draw' }, card('ghinda-as'),
      { type: 'draw' }, card('duba-as'), card('duba-2'),
    ],
  },

  douazecisiunu: {
    people: inTwo,
    begin: () => laid('douazecisiunu', { players: 2 }, { stock: cards('verde-8 duba-2 rosu-10 ghinda-4 ghinda-7 duba-9 verde-3 rosu-as'), first: 1, bank: 1, dealer: 1, turn: 0 }),
    moves: [{ type: 'bet', value: 3 }, { type: 'draw' }, { type: 'stop' }, { type: 'draw' }],
  },

  // The last four cards, after three aces have been turned over.
  minti: {
    people: inTwo,
    begin: () => laid('minti', { players: 2 }, {
      card: 'verde-as', stock: cards('rosu-9 duba-8 ghinda-3'), claimer: 0, turn: 0, next: 1, dealer: 1,
      log: ['ghinda', 'rosu', 'duba'].map((suit, i) => ({ seat: i % 2, rank: 'as', by: 1 - (i % 2), card: `${suit}-as`, lied: false, paid: 0 })),
    }),
    moves: [
      { type: 'claim', rank: 'as' }, { type: 'accuse' },
      { type: 'claim', rank: 'as' }, { type: 'accuse' },
      { type: 'claim', rank: '4' }, { type: 'believe' },
      { type: 'claim', rank: '3' }, { type: 'believe' },
    ],
  },

  popa: {
    people: inFour,
    begin: () => laid('popa', {}, {
      hands: [cards('verde-as rosu-as ghinda-4 ghinda-2 popa'), cards('verde-4 rosu-4 duba-4 verde-3'), cards('ghinda-3 rosu-3 duba-3 verde-2'), cards('duba-as ghinda-as rosu-2 duba-2')],
      dealer: 0, turn: 0,
    }),
    moves: [
      ...cards('popa popa popa duba-as ghinda-2 ghinda-2 ghinda-2 ghinda-as').map(card),
      ...[0, 1, 2].map((seat) => ({ type: 'knock', seat })),
    ],
  },
};

/** Whether two moves are the same one. */
export const same = (a, b) => ['type', 'value', 'card', 'suit', 'rank'].every((what) => a[what] === b[what]);
