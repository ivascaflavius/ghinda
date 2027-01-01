// kinds/american.js
// What the table shows and says for Șeptic american.

import { T } from '../text.js';
import { DECK_32, rankOf, sortCards, suitOf } from '../deck.js';
import * as Rules from '../games/american.js';
import { chooseMove } from '../ai/american.js';

const W = T.games.american.table;
const canPlay = (v) => Rules.movesFor(v, v.hand).filter((m) => m.type === 'card').map((m) => m.card);

// With two, whoever played an ace that skips has to play again.
const covering = (v) => v.options.aceSkips && v.counts.length === 2 && v.pile.at(-1).seat === 0 && rankOf(v.pile.at(-1).card) === 'as';

const lastly = (v) => (Rules.movesFor(v, v.hand).some((m) => m.type === 'last') ? [{ label: W.sayLast, sign: 'ultima', move: { type: 'last' } }] : []);

// What everybody has to know once somebody's cards are down.
function told(before, after, seat, names) {
  if (after.forgot === seat) return W.forgot(names[seat], seat === 0);
  if (!after.options.aceSkips || rankOf(Rules.topOf(after)) !== 'as' || after.phase !== 'play') return null;
  const aces = before.more ? (before.run ?? 0) + (after.pile.length > before.pile.length ? 1 : 0) : 1;
  const out = Rules.waiting(after, seat, aces);
  const who = Rules.nextTo(after, seat);
  return out > 1 ? W.waitMany(out) : W.waits(names[who], who === 0);
}

// Out of cards, while the others still play.
const watching = (v) => v.phase === 'play' && v.turn !== 0 && Rules.isOut(v, 0);

// Somebody has just got rid of the last card, and the others go on.
const gone = (after, seat, names) => (after.phase === 'play' && after.out?.at(-1) === seat ? W.isOut(names[seat], after.out.length, seat === 0) : null);

// Who finished first, and how it went for the player.
function result({ summary: { winner, change, order } }, names) {
  return {
    title: winner === 0 ? W.youWon(change[0]) : W.won(names[winner], change[winner]),
    note: order && winner !== 0 ? (change[0] ? W.alsoYou(order.indexOf(0) + 1, change[0]) : W.youWereLast) : null,
  };
}

export default {
  id: 'american',
  room: 7, // the hand grows
  Rules,
  chooseMove,
  solo: true,
  corn: true,
  deck: DECK_32,
  packets: [3, 2], // how many cards at a time
  main: ['players', 'target'],
  house: ['sameRank', 'sayLast', 'toTheEnd', 'drawUntil', 'aceSkips', 'twosDraw'],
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
    if (v.phase === 'summary') return seat === v.summary.winner || (v.summary.order && v.summary.change[seat]) ? { text: `+${v.summary.change[seat]}`, high: seat === v.summary.winner } : null;
    if (Rules.isOut(v, seat)) return { text: W.place(v.out.indexOf(seat) + 1) };
    return v.counts[seat] === 1 || (v.said && v.turn === seat) ? { text: W.last } : null;
  },
  pile: (v) => ({ count: v.left }),
  actions: (v) => (!v.choosing && !v.more && !v.drawn && !v.owed && canPlay(v).length ? [...lastly(v), { label: W.draw, sign: 'trag', move: { type: 'draw' } }] : []),
  watching,
  panel(v, names) {
    if (watching(v)) return { title: W.watching(v.out.indexOf(0) + 1), buttons: [{ label: W.finish, sign: 'icons/clepsidra', move: { type: 'finish' }, kind: 'pass' }] };
    if (v.phase === 'summary') return { ...result(v, names), buttons: [next(v)] };
    if (v.choosing) return { title: W.choose, buttons: Rules.movesFor(v, v.hand).map((move) => ({ label: T.suits[move.suit], suit: move.suit, note: W.have(v.hand.filter((card) => suitOf(card) === move.suit).length), move })) };
    if (v.more) return { title: W.more(T.ranks[v.more]), buttons: [...lastly(v), { label: W.enough, sign: 'stau', move: { type: 'stop' }, kind: 'pass' }] };
    if (v.owed) return { title: W.owed(v.owed), buttons: [{ label: W.take(v.owed), sign: 'iau', move: { type: 'draw' }, kind: 'pass' }, ...lastly(v)] };
    if (v.drawn) return { title: W.play, buttons: [...lastly(v), { label: W.keep, sign: 'pastrez', move: { type: 'pass' }, kind: 'pass' }] };
    if (canPlay(v).length) return null;
    const [move] = Rules.movesFor(v, v.hand);
    return { title: covering(v) ? `${W.cover}. ${W.nothing}` : W.nothing, buttons: [{ label: move.type === 'draw' ? W.draw : W.pass, sign: move.type === 'draw' ? 'trag' : 'pas', move, kind: 'pass' }] };
  },
  status: (v) => (v.choosing || v.more || v.owed || v.drawn || !canPlay(v).length ? '' : covering(v) ? W.cover : W.fits(v.suit, rankOf(v.pile.at(-1).card))),
  why: (v) => (v.more ? W.onlySame : v.owed ? W.onlyTwo : v.drawn ? W.onlyDrawn : W.mustFit(T.suits[v.suit])),
  hint(v) {
    if (v.phase !== 'play') return null;
    if (v.choosing) return 'suit';
    if (v.more) return null;
    if (v.owed) return 'owed';
    if (lastly(v).length) return 'last';
    if (v.drawn || !canPlay(v).length) return 'draw';
    return 'fit';
  },
  react(before, after, seat, move, names) {
    if (move.type === 'last') return { announce: W.said(names[seat], seat === 0), sound: 'knuckles', moment: seat ? 'ultima' : null };
    if (move.type === 'stop') return { announce: told(before, after, seat, names) };
    if (move.type === 'suit') return { announce: W.asks(names[seat], T.suits[move.suit], seat === 0), sound: 'chalk' };
    if (move.type === 'draw' && before.owed) return { announce: W.takes(names[seat], before.owed, seat === 0), sound: 'collect' };
    if (move.type === 'draw') return { sound: 'draw', say: W.draws(names[seat]) };
    return { say: W.passes(names[seat]) };
  },
  // Said about a card, besides who played it.
  called: (before, after, seat, card, names) => (after.more ? null : [gone(after, seat, names), told(before, after, seat, names)].filter(Boolean).join('. ') || null),
  moment: (before, after, seat, step) => {
    if (after.phase === 'summary') return seat ? 'runda_buna' : null;
    if (!['card', 'stop'].includes(step.type) || after.more) return null;
    if (seat && Rules.isOut(after, seat)) return 'runda_buna';
    return after.hands[seat].length === 1 && !before.options.sayLast ? 'ultima' : null;
  },
  // On the tally stick, for a round or one move in it.
  notchesNow: ({ owed, pile }) => ({ sase: owed >= 6 && pile.at(-1)?.seat === 0 && rankOf(pile.at(-1).card) === '2' }),
};

export function next(v) {
  return { label: v.winner !== null ? T.round.end : T.round.next, move: { type: 'next' }, kind: 'red' };
}
