// douazecisiunu.js
// The rules of Twenty-one with a bank that goes round, for two to four.
// Nothing here knows about the screen, the clock or Math.random().

import { DECK_32, rankOf } from '../deck.js';
import { createRandom } from '../random.js';
import { pack } from './pack.js';

export const OPTIONS = { players: [4, 2, 3], target: [2, 1, 3] }; // target: deals with each bank
export const DEFAULTS = { players: 4, target: 2 };
export const PURSE = 20;
const HELP = 10;
export const BETS = [1, 2, 3, 4, 5];

const VALUES = { as: 11, 10: 10, 9: 9, 8: 8, 7: 7, 4: 4, 3: 3, 2: 2 };
export const valueOf = (card) => VALUES[rankOf(card)];
export const total = (hand) => hand.reduce((sum, card) => sum + valueOf(card), 0);
// Two aces make 22, and win on the spot.
export const isFire = (hand) => hand.length === 2 && hand.every((card) => rankOf(card) === 'as');
export const isBust = (hand) => total(hand) > 21 && !isFire(hand);
export const teamOf = (seat) => seat;

const bankOf = (state) => (state.first + Math.floor(state.dealNo / state.options.target)) % state.options.players;

// Who's next after this seat, of those still in. The bank comes last.
function after(state, seat, seats) {
  const { players } = state.options;
  for (let i = 1; i <= players; i++) {
    const next = (seat + i) % players;
    if (next === state.bank) return state.bank;
    if (seats[next]) return next;
  }
  return state.bank;
}

function deal(state) {
  const { players } = state.options;
  const purse = [...state.purse];
  const helped = [...state.helped];
  // The host lends a hand once.
  purse.forEach((p, i) => { if (p <= 0 && !helped[i]) { purse[i] = HELP; helped[i] = true; } });
  const out = purse.map((p) => p <= 0);
  const s = { ...state, purse, helped, out, score: purse };
  if (out[0] || out.filter((o) => !o).length < 2) return close(s);
  const bank = bankOf(state);
  const start = { ...s, bank, dealer: bank, phase: 'bet', hands: Array.from({ length: players }, () => []), bets: new Array(players).fill(null), done: new Array(players).fill(false), summary: null, stock: pack(DECK_32, state) };
  return { ...start, turn: after(start, bank, out.map((o) => !o)) };
}

function close(state) {
  const winner = state.purse.indexOf(Math.max(...state.purse));
  return { ...state, phase: 'summary', winner, score: state.purse, summary: state.summary ?? { change: state.purse.map(() => 0) } };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => deal({ ...state, cut: at });

export function create(options = {}, seed = 1) {
  const all = { ...DEFAULTS, ...options };
  const { players } = all;
  return deal({
    game: 'douazecisiunu', options: all, seed: seed >>> 0, dealNo: 0, cut: null, n: 0, first: Math.floor(createRandom(seed)() * players),
    purse: new Array(players).fill(PURSE), helped: new Array(players).fill(false), winner: null,
  });
}

export const deals = ({ options }) => options.players * options.target;

export function legalMoves(state, seat) {
  if (state.phase === 'summary') return [{ type: 'next' }];
  if (state.phase === 'over' || state.turn !== seat) return [];
  if (state.phase === 'bet') return BETS.filter((value) => value <= state.purse[seat]).map((value) => ({ type: 'bet', value }));
  return [{ type: 'draw' }, { type: 'stop' }];
}

// Moves on past those with nothing to decide, and settles up after the bank.
function goOn(state) {
  let s = state;
  while (true) {
    const { turn, bank, hands, done } = s;
    if (!done[turn] && !isFire(hands[turn]) && total(hands[turn]) < 21) {
      // With nobody left to beat, the bank doesn't need to draw.
      if (turn !== bank || hands.some((hand, i) => s.bets[i] && !isBust(hand) && !isFire(hand))) return s;
    }
    s = { ...s, done: done.map((d, i) => d || i === turn) };
    if (turn === bank) return settle(s);
    s = { ...s, turn: after(s, turn, s.bets.map(Boolean)) };
  }
}

function settle(state) {
  const { bank, hands, bets } = state;
  const change = hands.map(() => 0);
  const mine = hands[bank];
  bets.forEach((bet, i) => {
    if (!bet || i === bank) return;
    const hand = hands[i];
    let won = 1;
    if (isBust(hand) || isFire(mine)) won = -1;
    else if (isFire(hand)) won = 2;
    else if (!isBust(mine) && total(mine) >= total(hand)) won = -1;
    change[i] = won * bet;
    change[bank] -= won * bet;
  });
  // What the bank can't pay, the host does.
  const purse = state.purse.map((p, i) => Math.max(0, p + change[i]));
  const s = { ...state, phase: 'summary', turn: 0, purse, score: purse, summary: { change } };
  return state.dealNo + 1 >= deals(state) ? close(s) : s;
}

export function apply(state, move) {
  const legal = legalMoves(state, state.turn).some((m) => m.type === move.type && m.value === move.value);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  const s = { ...state, n: state.n + 1 };
  const seat = state.turn;
  if (move.type === 'next') return state.winner !== null ? { ...s, phase: 'over' } : deal({ ...s, dealNo: state.dealNo + 1, cut: null });
  if (move.type === 'bet') {
    const bets = state.bets.map((bet, i) => (i === seat ? move.value : bet));
    const next = after(state, seat, state.out.map((o) => !o));
    if (next !== state.bank) return { ...s, bets, turn: next };
    const stock = [...state.stock];
    const hands = state.hands.map((_, i) => (bets[i] || i === state.bank ? stock.splice(0, 2) : []));
    const playing = { ...s, bets, hands, stock, phase: 'play' };
    return goOn({ ...playing, turn: after(playing, state.bank, bets.map(Boolean)) });
  }
  if (move.type === 'stop') return goOn({ ...s, done: state.done.map((d, i) => d || i === seat) });
  const hands = state.hands.map((hand, i) => (i === seat ? [...hand, state.stock[0]] : hand));
  return goOn({ ...s, hands, stock: state.stock.slice(1) });
}

export function view(state, seat) {
  const { hands, stock, seed, ...open } = state;
  // Open to all: the bank's first card, whoever is over or has two aces, and
  // everything at the end.
  const shown = hands.map((hand, i) => (state.phase === 'summary' || i === seat || (hand.length && (isBust(hand) || isFire(hand))) ? hand : hand.map((card, k) => (i === state.bank && k === 0 ? card : null))));
  return { ...open, seat, hand: hands[seat], shown, counts: hands.map((hand) => hand.length), left: stock.length };
}
