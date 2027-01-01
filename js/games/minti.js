// minti.js
// The rules of Minți!: draw a card, say what it is, and be believed or not.
// Nothing here knows about the screen, the clock or Math.random().

import { DECK_32, RANKS, rankOf } from '../deck.js';
import { createRandom } from '../random.js';
import { pack } from './pack.js';

export const OPTIONS = { players: [4, 2, 3] };
export const DEFAULTS = { players: 4 };
export const PURSE = 20;
// What a claim is worth.
export const WORTH = { as: 6, 10: 5, 4: 4, 3: 3, 2: 2, 9: 1, 8: 1, 7: 1 };
export const teamOf = (seat) => seat;

function draw(state) {
  const { players } = state.options;
  const alive = state.purse.filter((p) => p > 0).length;
  if (!state.stock.length || alive < 2 || state.purse[0] <= 0) {
    return { ...state, phase: 'summary', turn: 0, card: null, claimer: null, claim: null, summary: { change: state.purse.map((p) => p - PURSE) }, winner: state.purse.indexOf(Math.max(...state.purse)) };
  }
  let next = state.next;
  while (state.purse[next] <= 0) next = (next + 1) % players;
  return { ...state, phase: 'play', turn: next, claimer: next, card: state.stock[0], stock: state.stock.slice(1), claim: null, next: (next + 1) % players };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => draw({ ...state, next: state.dealer, stock: pack(DECK_32, { ...state, cut: at }), cut: at });

export function create(options = {}, seed = 1) {
  const all = { ...DEFAULTS, ...options };
  const { players } = all;
  const first = Math.floor(createRandom(seed)() * players);
  return draw({
    game: 'minti', options: all, seed: seed >>> 0, dealNo: 0, cut: null, n: 0, dealer: first, next: first, winner: null, summary: null,
    stock: pack(DECK_32, { seed, dealNo: 0 }), purse: new Array(players).fill(PURSE), score: new Array(players).fill(PURSE),
    hands: Array.from({ length: players }, () => []),
    log: [], // every claim that's settled: { seat, rank, by, card, lied }; card and lied only if it was turned over
    drawn: Array.from({ length: players }, () => []), // what each has seen for themselves
    fooled: new Array(players).fill(0), // lies that everybody believed
  });
}

export function legalMoves(state, seat) {
  if (state.phase === 'summary') return [{ type: 'next' }];
  if (state.phase === 'over' || state.turn !== seat) return [];
  if (state.claim === null) return RANKS.map((rank) => ({ type: 'claim', rank }));
  return [{ type: 'believe' }, { type: 'accuse' }];
}

function settle(state, by) {
  const { claimer, claim, card } = state;
  const worth = WORTH[claim];
  const lied = rankOf(card) !== claim;
  const purse = [...state.purse];
  const fooled = [...state.fooled];
  let entry = { seat: claimer, rank: claim, by };
  if (by === null) {
    purse[claimer] += worth;
    if (lied) fooled[claimer] += 1;
  } else {
    const [from, to, sum] = lied ? [claimer, by, worth] : [by, claimer, worth * 2];
    const paid = Math.min(purse[from], sum);
    purse[from] -= paid;
    purse[to] += paid;
    entry = { ...entry, card, lied, paid };
  }
  const drawn = state.drawn.map((cards, i) => (i === claimer ? [...cards, card] : cards));
  return draw({ ...state, purse, score: purse, fooled, drawn, log: [...state.log, entry] });
}

export function apply(state, move) {
  const legal = legalMoves(state, state.turn).some((m) => m.type === move.type && m.rank === move.rank);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  const s = { ...state, n: state.n + 1 };
  const { players } = state.options;
  if (move.type === 'next') return { ...s, phase: 'over' };
  if (move.type === 'accuse') return settle(s, state.turn);
  const claimed = move.type === 'claim' ? { ...s, claim: move.rank } : s;
  let next = (state.turn + 1) % players;
  while (next !== state.claimer && state.purse[next] <= 0) next = (next + 1) % players;
  return next === state.claimer ? settle(claimed, null) : { ...claimed, turn: next };
}

export function view(state, seat) {
  const { stock, seed, card, drawn, fooled, hands, ...open } = state;
  const mine = state.claimer === seat && card ? [card] : [];
  const turned = state.log.filter((e) => e.card).map((e) => e.card);
  return {
    ...open, seat, hand: mine, left: stock.length,
    counts: state.purse.map((_, i) => (i === state.claimer && state.phase === 'play' ? 1 : 0)),
    turned, // for everybody to see
    known: [...new Set([...turned, ...drawn[seat], ...mine])],
  };
}

// Aces that were lies and that everybody believed. What was drawn is in the
// same order as what was said.
export const falseAces = ({ log, drawn }) => log.filter((e) => e.seat === 0)
  .filter((e, i) => e.rank === 'as' && e.by === null && !drawn[0][i].endsWith('-as')).length;

/** Whether the player has never said anything but the truth, and said something. */
export const onlyTruth = ({ log, drawn }) => ((own) => own.length > 0 && own.every((e, i) => e.rank === rankOf(drawn[0][i])))(log.filter((e) => e.seat === 0));
