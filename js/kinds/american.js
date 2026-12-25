// kinds/american.js
// What the table shows and says for Șeptic american.

import { T } from '../text.js';
import { DECK_32, rankOf, sortCards } from '../deck.js';
import * as Rules from '../games/american.js';
import { chooseMove } from '../ai/american.js';

const W = T.games.american.table;
const canPlay = (v) => Rules.movesFor(v, v.hand).filter((m) => m.type === 'card').map((m) => m.card);

export default {
  id: 'american',
  Rules,
  chooseMove,
  solo: true,
  deck: DECK_32,
  packets: [3, 2], // how many cards at a time
  main: ['players', 'target'],
  house: ['drawUntil', 'aceSkips'],
  short: { target: 5 },
  seats: ({ players }) => players,
  sort: sortCards,
  plays: (v) => v.pile.slice(-3),
  heap: true,
  best: () => null,
  cards: (v) => (v.phase === 'play' && !v.choosing ? canPlay(v) : []),
  pair: () => false,
  // A seven, and harder still the card that ends the round.
  slam: (before, { card }) => (before.hands[before.turn].length === 1 ? 2 : Number(rankOf(card) === '7')),

  purse: (v, seat) => String(v.score[seat]),
  open: (v, seat) => v.shown?.[seat],
  boxes: (v) => [{ label: W.suit, suit: v.suit }],
  line: () => null,
  tag: (v, seat) => {
    if (v.phase === 'summary') return seat === v.summary.winner ? { text: `+${v.summary.change[seat]}`, high: true } : null;
    return v.counts[seat] === 1 ? { text: W.last } : null;
  },
  pile: (v) => ({ count: v.left }),
  actions: (v) => (!v.choosing && !v.drawn && canPlay(v).length ? [{ label: W.draw, move: { type: 'draw' } }] : []),
  panel(v, names) {
    if (v.phase === 'summary') return { title: v.summary.winner === 0 ? W.youWon(v.summary.change[0]) : W.won(names[v.summary.winner], v.summary.change[v.summary.winner]), buttons: [next(v)] };
    if (v.choosing) return { title: W.choose, buttons: Rules.movesFor(v, v.hand).map((move) => ({ label: T.suits[move.suit], suit: move.suit, move })) };
    if (v.drawn) return { title: W.play, buttons: [{ label: W.keep, move: { type: 'pass' }, kind: 'pass' }] };
    if (canPlay(v).length) return null;
    const [move] = Rules.movesFor(v, v.hand);
    return { title: W.nothing, buttons: [{ label: move.type === 'draw' ? W.draw : W.pass, move, kind: 'pass' }] };
  },
  status: (v) => (v.choosing || v.drawn || !canPlay(v).length ? '' : T.table.yourTurn),
  why: (v) => (v.drawn ? W.onlyDrawn : W.mustFit(T.suits[v.suit])),
  hint(v) {
    if (v.phase !== 'play') return null;
    if (v.choosing) return 'suit';
    if (v.drawn || !canPlay(v).length) return 'draw';
    return 'fit';
  },
  react(before, after, seat, move, names) {
    if (move.type === 'suit') return { announce: W.asks(names[seat], T.suits[move.suit], seat === 0), sound: 'chalk' };
    if (move.type === 'draw') return { sound: 'draw', say: W.draws(names[seat]) };
    return { say: W.passes(names[seat]) };
  },
  moment: (before, after, seat) => {
    if (after.phase === 'summary') return seat ? 'runda_buna' : null;
    return after.hands[seat].length === 1 ? 'ultima' : null;
  },
};

export function next(v) {
  return { label: v.winner !== null ? T.round.end : T.round.next, move: { type: 'next' }, kind: 'red' };
}
