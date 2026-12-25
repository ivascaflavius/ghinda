// popa.js
// The rules of Popa prostu'. The quick part is the players' business: here a
// knock simply comes before or after another. Nothing here knows about the
// screen, the clock or Math.random().

import { deckOf, rankOf, strengthOf } from '../deck.js';
import { createRandom, mixSeed, shuffle } from '../random.js';
import { pack } from './pack.js';

export const OPTIONS = { pace: ['iute', 'tihnit'], target: [4, 2] };
export const DEFAULTS = { pace: 'iute', target: 4 };
export const POPA = 'popa';
export const DECK = [...deckOf(['as', '4', '3', '2']), POPA];
export const WORD = 'POPA';
const SEATS = 4;
const TOO_LONG = 60;

export const teamOf = (seat) => seat;

function deal(state) {
  const cards = pack(DECK, state);
  const hands = [[], [], [], []];
  cards.forEach((card, i) => hands[(state.dealer + i) % SEATS].push(card)); // the dealer gets the fifth
  return { ...state, phase: 'play', hands, turn: state.dealer, passes: 0, knocks: [], draws: null, summary: null };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => deal({ ...state, cut: at });

export function create(options = {}, seed = 1) {
  return deal({ game: 'popa', options: { ...DEFAULTS, ...options }, seed: seed >>> 0, dealNo: 0, cut: null, n: 0, dealer: Math.floor(createRandom(seed)() * SEATS), score: [0, 0, 0, 0], winner: null, loser: null });
}

const same = (hand) => {
  const counts = {};
  hand.forEach((card) => { if (card !== POPA) counts[rankOf(card)] = (counts[rankOf(card)] ?? 0) + 1; });
  return counts;
};
export const mostAlike = (hand) => Math.max(0, ...Object.values(same(hand)));
export const hasFour = (hand) => mostAlike(hand) === 4;

export function legalMoves(state, seat) {
  if (state.phase === 'summary') return [{ type: 'next' }];
  if (state.phase === 'over') return [];
  const knock = state.knocks.includes(seat) ? [] : [{ type: 'knock', seat }];
  if (state.phase === 'knock') return knock;
  return [...(state.turn === seat ? state.hands[seat].map((card) => ({ type: 'card', card })) : []), ...knock];
}

function finish(state, change, summary) {
  const score = state.score.map((s, i) => s + change[i]);
  const most = Math.max(...score);
  const over = most >= state.options.target;
  // If two get there together, it's the one who was last.
  const loser = over ? (score[summary.last] === most ? summary.last : score.indexOf(most)) : null;
  const winner = over ? score.indexOf(Math.min(...score)) : null;
  return { ...state, phase: 'summary', turn: 0, score, loser, winner, summary: { ...summary, change } };
}

function settle(state, last) {
  const change = [0, 0, 0, 0];
  change[last] += 1;
  const popa = state.hands.findIndex((hand) => hand.includes(POPA));
  if (popa !== state.knocks[0]) change[popa] += 1;
  return finish(state, change, { how: 'last', first: state.knocks[0], last, popa });
}

// Without hurry: everybody but the first draws one of the other cards, and
// the lowest is last. Those level draw again.
function lots(state) {
  const random = createRandom(mixSeed(state.seed ^ 0x71c3, state.dealNo));
  const cards = shuffle(deckOf(['10', '9', '8', '7']), random);
  const draws = {};
  let left = [0, 1, 2, 3].filter((seat) => seat !== state.knocks[0]);
  while (left.length > 1) {
    left.forEach((seat) => { draws[seat] = cards.pop(); });
    const low = Math.min(...left.map((seat) => strengthOf(draws[seat])));
    left = left.filter((seat) => strengthOf(draws[seat]) === low);
  }
  return settle({ ...state, draws }, left[0]);
}

export function apply(state, move) {
  const seat = move.seat ?? state.turn;
  const legal = legalMoves(state, seat).some((m) => m.type === move.type && m.card === move.card);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  const s = { ...state, n: state.n + 1 };
  if (move.type === 'next') {
    if (state.winner !== null) return { ...s, phase: 'over' };
    return deal({ ...s, dealNo: state.dealNo + 1, cut: null, dealer: (state.dealer + 1) % SEATS });
  }
  if (move.type === 'card') {
    const to = (state.turn + 1) % SEATS;
    const hands = state.hands.map((hand, i) => {
      if (i === state.turn) return hand.filter((card) => card !== move.card);
      return i === to ? [...hand, move.card] : hand;
    });
    const after = { ...s, hands, turn: to, passes: state.passes + 1 };
    return after.passes < TOO_LONG ? after : finish(after, [0, 0, 0, 0], { how: 'long', last: 0 });
  }
  if (!state.knocks.length && !hasFour(state.hands[seat])) {
    const change = [0, 0, 0, 0];
    change[seat] = 1;
    return finish(s, change, { how: 'wrong', last: seat });
  }
  const after = { ...s, phase: 'knock', knocks: [...state.knocks, seat] };
  if (state.options.pace === 'tihnit') return lots(after);
  if (after.knocks.length < SEATS - 1) return after;
  return settle(after, [0, 1, 2, 3].find((i) => !after.knocks.includes(i)));
}

export function view(state, seat) {
  const { hands, seed, ...open } = state;
  return { ...open, seat, hand: hands[seat], counts: hands.map((hand) => hand.length), ...(state.phase === 'summary' ? { shown: hands } : {}) };
}
