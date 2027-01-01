// saizecisase.js
// The rules of Sixty-six for two, for three each for themselves, or for four
// in teams. Four have all the cards in their hands from the start. Nothing here knows about the screen, the
// clock or Math.random().

import { DECK_24, cardOf, pointsOf, rankOf, strengthOf, suitOf } from '../deck.js';
import { createRandom } from '../random.js';
import { gather, pack } from './pack.js';

export const OPTIONS = { players: [2, 3, 4], target: [7, 3, 11], gathered: [false, true] };
export const DEFAULTS = { players: 2, target: 7, gathered: false };
export const GOAL = 66;
export const LAST = 10; // for the last trick
const HAND = 6;

export const teamOf = (seat, players = 2) => (players === 4 ? seat % 2 : seat);
const sizeOf = ({ options }) => options.players ?? 2; // games saved before there was a choice
const sidesOf = (players) => (players === 4 ? 2 : players);
export const worth = pointsOf;

function deal(state) {
  const cards = pack(DECK_24, state);
  const up = cards.at(-1); // under the pack, face up: the last to be drawn
  const players = sizeOf(state);
  const none = new Array(sidesOf(players)).fill(0);
  return {
    ...state,
    phase: 'play',
    // With four, the last card is the dealer's own, and shows the trump.
    hands: Array.from({ length: players }, (_, seat) => { const at = players === 4 ? (seat - state.dealer + 3) % 4 : seat; return cards.slice(at * HAND, (at + 1) * HAND); }),
    stock: cards.slice(HAND * players),
    up,
    trump: suitOf(up),
    turn: (state.dealer + 1) % players,
    trick: [],
    tricks: [],
    taken: [...none], // tricks, by side like the points
    points: [...none],
    waiting: [...none], // calls that count from the first trick on
    calls: [],
    swapped: null, // the trump that somebody got for the nine
    closed: null, // { seat, taken: tricks the other one had }
    summary: null,
  };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => deal({ ...state, cut: at });

export function create(options = {}, seed = 1) {
  const all = { ...DEFAULTS, ...options };
  return deal({ game: 'saizecisase', options: all, seed: seed >>> 0, dealNo: 0, cut: null, dealer: Math.floor(createRandom(seed)() * all.players), score: new Array(sidesOf(all.players)).fill(0), winner: null });
}

export function winning(trick, trump) {
  return trick.reduce((a, b) => {
    if (!a) return b;
    if (suitOf(a.card) === suitOf(b.card)) return strengthOf(b.card) > strengthOf(a.card) ? b : a;
    return suitOf(b.card) === trump ? b : a;
  }, null);
}

// Once the pack is closed or gone, suit, a higher card and trumps are musts.
export const strict = ({ closed, left }) => closed !== null || left === 0;

export function playable(hand, trick, trump, must) {
  if (!trick.length || !must) return hand;
  const [{ card }] = trick;
  const same = hand.filter((c) => suitOf(c) === suitOf(card));
  const best = winning(trick, trump).card;
  const over = (cards) => { const higher = cards.filter((c) => suitOf(c) === suitOf(best) && strengthOf(c) > strengthOf(best)); return higher.length ? higher : cards; };
  if (same.length) return over(same);
  const trumps = hand.filter((c) => suitOf(c) === trump);
  return trumps.length ? over(trumps) : hand;
}

export const canSwap = ({ trick, closed, taken, trump, options }, hand, left, seat) => !trick.length && !closed && left >= (options?.players ?? 2) && taken[teamOf(seat, options?.players)] > 0 && hand.includes(cardOf(trump, '9'));
export const canClose = ({ trick, closed, options }, left) => !trick.length && !closed && left >= 2 * (options?.players ?? 2);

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

// Ends the round for this side. Closed and not made, everybody else gets it.
function finish(state, winner, how) {
  const others = state.points.map((_, i) => i).filter((i) => i !== winner);
  let worthOf = 1;
  if (state.closed && state.closed.seat !== winner) worthOf = state.closed.taken === 0 ? 3 : 2;
  else if (others.every((i) => state.taken[i] === 0)) worthOf = 3;
  else if (others.every((i) => state.points[i] < 33)) worthOf = 2;
  const change = state.points.map((_, i) => (i === winner || (how === 'failed' && i !== state.closed.seat) ? worthOf : 0));
  const score = state.score.map((s, i) => s + change[i]);
  const most = Math.max(...score);
  const alone = score.filter((s) => s === most).length === 1; // or another round decides
  return { ...state, phase: 'summary', summary: { points: state.points, change, winner, how }, score, winner: most >= state.options.target && alone ? score.indexOf(most) : null };
}

function playCard(state, card) {
  const seat = state.turn;
  const players = sizeOf(state);
  const side = teamOf(seat, players);
  const call = callFor(state.hands[seat], card, state);
  const points = [...state.points];
  const waiting = [...state.waiting];
  if (call) (state.taken[side] ? points : waiting)[side] += call.points;
  const after = {
    ...state, points, waiting,
    hands: state.hands.map((hand, i) => (i === seat ? hand.filter((c) => c !== card) : hand)),
    calls: call ? [...state.calls, { seat, ...call }] : state.calls,
    trick: [...state.trick, { seat, card }],
    turn: (seat + 1) % players,
  };
  if (points[side] >= GOAL) return finish(after, side, 'goal');
  if (after.trick.length < players) return after;
  const { seat: taker } = winning(after.trick, state.trump);
  const winner = teamOf(taker, players);
  const taken = [...state.taken];
  taken[winner] += 1;
  points[winner] += after.trick.reduce((sum, play) => sum + pointsOf(play.card), 0) + waiting[winner];
  waiting[winner] = 0;
  const hands = after.hands.map((hand) => [...hand]);
  const stock = [...state.stock];
  if (!state.closed && stock.length) for (let i = 0; i < players; i++) hands[(taker + i) % players].push(stock.shift());
  const done = { ...after, hands, stock, taken, trick: [], tricks: [...state.tricks, { cards: after.trick, winner: taker }], turn: taker };
  const last = !hands[0].length;
  if (last && !state.closed) points[winner] += LAST;
  if (points[winner] >= GOAL) return finish(done, winner, 'goal');
  if (!last) return done;
  const most = Math.max(...points);
  if (state.closed) return finish(done, points.map((p, i) => [p, i]).filter(([, i]) => i !== state.closed.seat).sort((x, y) => y[0] - x[0])[0][1], 'failed');
  return finish(done, points[winner] === most ? winner : points.indexOf(most), 'most');
}

export function apply(state, move) {
  const legal = legalMoves(state, state.turn).some((m) => m.type === move.type && m.card === move.card);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  const seat = state.turn;
  if (move.type === 'card') return playCard(state, move.card);
  if (move.type === 'close') return { ...state, closed: { seat, taken: Math.max(...state.taken.filter((_, i) => i !== seat)), at: state.tricks.length } };
  if (move.type === 'swap') {
    const nine = cardOf(state.trump, '9');
    return {
      ...state, up: nine, swapped: { seat, card: state.up, at: state.tricks.length },
      hands: state.hands.map((hand, i) => (i === seat ? [...hand.filter((c) => c !== nine), state.up] : hand)),
      stock: [...state.stock.slice(0, -1), nine],
    };
  }
  if (state.winner !== null) return { ...state, phase: 'over' };
  return deal({ ...state, dealNo: state.dealNo + 1, cut: null, heap: state.options.gathered ? gather(DECK_24, state, (seat) => teamOf(seat, sizeOf(state))) : null, dealer: (state.dealer + 1) % sizeOf(state) });
}

export function view(state, seat) {
  const { hands, stock, seed, heap, ...open } = state;
  return { ...open, seat, hand: hands[seat], counts: hands.map((hand) => hand.length), left: stock.length };
}
