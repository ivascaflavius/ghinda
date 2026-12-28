// saizecisase.js
// The rules of Sixty-six for two. Nothing here knows about the screen, the
// clock or Math.random().

import { DECK_24, cardOf, pointsOf, rankOf, strengthOf, suitOf } from '../deck.js';
import { createRandom } from '../random.js';
import { gather, pack } from './pack.js';

export const OPTIONS = { target: [7, 3, 11], gathered: [false, true] };
export const DEFAULTS = { target: 7, gathered: false };
export const GOAL = 66;
const HAND = 6;

export const teamOf = (seat) => seat;
export const worth = pointsOf;

function deal(state) {
  const cards = pack(DECK_24, state);
  const up = cards.at(-1); // under the pack, face up: the last to be drawn
  return {
    ...state,
    phase: 'play',
    hands: [cards.slice(0, HAND), cards.slice(HAND, HAND * 2)],
    stock: cards.slice(HAND * 2),
    up,
    trump: suitOf(up),
    turn: 1 - state.dealer,
    trick: [],
    tricks: [],
    taken: [0, 0], // tricks
    points: [0, 0],
    waiting: [0, 0], // calls that count from the first trick on
    calls: [],
    swapped: null, // the trump that somebody got for the nine
    closed: null, // { seat, taken: tricks the other one had }
    summary: null,
  };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => deal({ ...state, cut: at });

export function create(options = {}, seed = 1) {
  return deal({ game: 'saizecisase', options: { ...DEFAULTS, ...options }, seed: seed >>> 0, dealNo: 0, cut: null, dealer: createRandom(seed)() < 0.5 ? 0 : 1, score: [0, 0], winner: null });
}

export function winning(trick, trump) {
  if (trick.length < 2) return trick[0] ?? null;
  const [a, b] = trick;
  if (suitOf(a.card) === suitOf(b.card)) return strengthOf(b.card) > strengthOf(a.card) ? b : a;
  return suitOf(b.card) === trump ? b : a;
}

// Once the pack is closed or gone, suit, a higher card and trumps are musts.
export const strict = ({ closed, left }) => closed !== null || left === 0;

export function playable(hand, trick, trump, must) {
  if (!trick.length || !must) return hand;
  const [{ card }] = trick;
  const same = hand.filter((c) => suitOf(c) === suitOf(card));
  const higher = same.filter((c) => strengthOf(c) > strengthOf(card));
  if (higher.length) return higher;
  if (same.length) return same;
  const trumps = hand.filter((c) => suitOf(c) === trump);
  return trumps.length ? trumps : hand;
}

export const canSwap = ({ trick, closed, taken, trump }, hand, left, seat) => !trick.length && !closed && left >= 2 && taken[seat] > 0 && hand.includes(cardOf(trump, '9'));
export const canClose = ({ trick, closed }, left) => !trick.length && !closed && left >= 4;

export function legalMoves(state, seat) {
  if (state.phase === 'summary') return [{ type: 'next' }];
  if (state.phase === 'over' || state.turn !== seat) return [];
  const hand = state.hands[seat];
  const left = state.stock.length;
  const moves = playable(hand, state.trick, state.trump, strict({ ...state, left })).map((card) => ({ type: 'card', card }));
  if (canSwap(state, hand, left, seat)) moves.push({ type: 'swap' });
  if (canClose(state, left)) moves.push({ type: 'close' });
  return moves;
}

export function callFor(hand, card, { trick, trump }) {
  const other = { 4: '3', 3: '4' }[rankOf(card)];
  if (!other || trick.length || !hand.includes(cardOf(suitOf(card), other))) return null;
  return { suit: suitOf(card), points: suitOf(card) === trump ? 40 : 20 };
}

// Ends the round for this winner.
function finish(state, winner, how) {
  const other = 1 - winner;
  let worthOf = 1;
  if (state.closed && state.closed.seat !== winner) worthOf = state.closed.taken === 0 ? 3 : 2;
  else if (state.taken[other] === 0) worthOf = 3;
  else if (state.points[other] < 33) worthOf = 2;
  const change = [0, 0];
  change[winner] = worthOf;
  const score = state.score.map((s, i) => s + change[i]);
  return { ...state, phase: 'summary', summary: { points: state.points, change, winner, how }, score, winner: score[winner] >= state.options.target ? winner : null };
}

function playCard(state, card) {
  const seat = state.turn;
  const call = callFor(state.hands[seat], card, state);
  const points = [...state.points];
  const waiting = [...state.waiting];
  if (call) (state.taken[seat] ? points : waiting)[seat] += call.points;
  const after = {
    ...state, points, waiting,
    hands: state.hands.map((hand, i) => (i === seat ? hand.filter((c) => c !== card) : hand)),
    calls: call ? [...state.calls, { seat, ...call }] : state.calls,
    trick: [...state.trick, { seat, card }],
    turn: 1 - seat,
  };
  if (points[seat] >= GOAL) return finish(after, seat, 'goal');
  if (after.trick.length < 2) return after;
  const { seat: winner } = winning(after.trick, state.trump);
  const taken = [...state.taken];
  taken[winner] += 1;
  points[winner] += after.trick.reduce((sum, play) => sum + pointsOf(play.card), 0) + waiting[winner];
  waiting[winner] = 0;
  const hands = after.hands.map((hand) => [...hand]);
  const stock = [...state.stock];
  if (!state.closed && stock.length) { hands[winner].push(stock.shift()); hands[1 - winner].push(stock.shift()); }
  const done = { ...after, hands, stock, taken, trick: [], tricks: [...state.tricks, { cards: after.trick, winner }], turn: winner };
  const last = !hands[0].length;
  if (last && !state.closed) points[winner] += 10;
  if (points[winner] >= GOAL) return finish(done, winner, 'goal');
  if (!last) return done;
  if (state.closed) return finish(done, 1 - state.closed.seat, 'failed');
  return finish(done, points[0] === points[1] ? winner : Number(points[1] > points[0]), 'most');
}

export function apply(state, move) {
  const legal = legalMoves(state, state.turn).some((m) => m.type === move.type && m.card === move.card);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  const seat = state.turn;
  if (move.type === 'card') return playCard(state, move.card);
  if (move.type === 'close') return { ...state, closed: { seat, taken: state.taken[1 - seat], at: state.tricks.length } };
  if (move.type === 'swap') {
    const nine = cardOf(state.trump, '9');
    return {
      ...state, up: nine, swapped: { seat, card: state.up, at: state.tricks.length },
      hands: state.hands.map((hand, i) => (i === seat ? [...hand.filter((c) => c !== nine), state.up] : hand)),
      stock: [...state.stock.slice(0, -1), nine],
    };
  }
  if (state.winner !== null) return { ...state, phase: 'over' };
  return deal({ ...state, dealNo: state.dealNo + 1, cut: null, heap: state.options.gathered ? gather(DECK_24, state, teamOf) : null, dealer: 1 - state.dealer });
}

export function view(state, seat) {
  const { hands, stock, seed, heap, ...open } = state;
  return { ...open, seat, hand: hands[seat], counts: hands.map((hand) => hand.length), left: stock.length };
}
