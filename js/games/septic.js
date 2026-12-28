// septic.js
// The rules of Șeptic, for two, for four in teams, or for three. Three leave
// out two eights, so the cards come out even, and the other two cut like the
// sevens. Nothing here knows about the screen, the clock or Math.random().

import { DECK_32, rankOf } from '../deck.js';
import { createRandom } from '../random.js';
import { gather, pack } from './pack.js';

export const OPTIONS = { players: [2, 3, 4], target: [3, 1, 5], gathered: [false, true] };
export const DEFAULTS = { players: 2, target: 3, gathered: false };
export const HAND = 4;
export const TOTAL = 8;

export const DECK_30 = DECK_32.filter((card) => !['verde-8', 'duba-8'].includes(card));

export const teamOf = (seat, players = 2) => (players === 3 ? seat : seat % 2);
export const worth = (card) => (['as', '10'].includes(rankOf(card)) ? 1 : 0);
export const cuts = (card, trick, players) => !trick.length || rankOf(card) === '7' || (players === 3 && rankOf(card) === '8') || rankOf(card) === rankOf(trick[0].card);

function deal(state) {
  const { players } = state.options;
  const cards = pack(players === 3 ? DECK_30 : DECK_32, state);
  return {
    ...state,
    phase: 'play',
    hands: Array.from({ length: players }, (_, i) => cards.slice(i * HAND, (i + 1) * HAND)),
    stock: cards.slice(players * HAND),
    leader: (state.dealer + 1) % players,
    turn: (state.dealer + 1) % players,
    trick: [],
    tricks: [],
    points: new Array(players === 3 ? 3 : 2).fill(0),
    summary: null,
  };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => deal({ ...state, cut: at });

export function create(options = {}, seed = 1) {
  const all = { ...DEFAULTS, ...options };
  return deal({ game: 'septic', options: all, seed: seed >>> 0, dealNo: 0, cut: null, dealer: Math.floor(createRandom(seed)() * all.players), score: new Array(all.players === 3 ? 3 : 2).fill(0), winner: null });
}

// The last card that matched the first one, or a seven, takes the lot.
export const winning = (trick, players) => trick.reduce((best, play) => (cuts(play.card, trick, players) ? play : best), null);

// Everybody has played, the others are winning, and whoever began may go on.
export const mayGoOn = ({ trick, options }) => trick.length > 0 && trick.length % options.players === 0;

export function legalMoves(state, seat) {
  if (state.phase === 'summary') return [{ type: 'next' }];
  if (state.phase === 'over' || state.turn !== seat) return [];
  const hand = state.hands[seat];
  if (!mayGoOn(state)) return hand.map((card) => ({ type: 'card', card }));
  return [{ type: 'stop' }, ...hand.filter((card) => cuts(card, state.trick, state.options.players)).map((card) => ({ type: 'card', card }))];
}

function take(state) {
  const { players } = state.options;
  const { seat: winner } = winning(state.trick, players);
  const points = [...state.points];
  points[teamOf(winner, players)] += state.trick.reduce((sum, { card }) => sum + worth(card), 0);
  const hands = state.hands.map((hand) => [...hand]);
  const stock = [...state.stock];
  for (let i = 0; stock.length && hands.some((hand) => hand.length < HAND); i++) {
    const seat = (winner + i) % players;
    if (hands[seat].length < HAND) hands[seat].push(stock.shift());
  }
  const after = { ...state, hands, stock, points, trick: [], tricks: [...state.tricks, { cards: state.trick, winner }], leader: winner, turn: winner };
  if (hands.some((hand) => hand.length)) return after;
  const most = Math.max(...points);
  const alone = points.filter((p) => p === most).length === 1;
  const change = points.map((p) => (alone && p === most ? 1 : 0));
  const score = state.score.map((s, i) => s + change[i]);
  const best = score.findIndex((s) => s >= state.options.target);
  return { ...after, phase: 'summary', summary: { points, change }, score, winner: best < 0 ? null : best };
}

export function apply(state, move) {
  const legal = legalMoves(state, state.turn).some((m) => m.type === move.type && m.card === move.card);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  if (move.type === 'next') {
    if (state.winner !== null) return { ...state, phase: 'over' };
    return deal({ ...state, dealNo: state.dealNo + 1, cut: null, heap: state.options.gathered ? gather(state.options.players === 3 ? DECK_30 : DECK_32, state, (seat) => teamOf(seat, state.options.players)) : null, dealer: (state.dealer + 1) % state.options.players });
  }
  if (move.type === 'stop') return take(state);
  const seat = state.turn;
  const after = {
    ...state,
    hands: state.hands.map((hand, i) => (i === seat ? hand.filter((card) => card !== move.card) : hand)),
    trick: [...state.trick, { seat, card: move.card }],
    turn: (seat + 1) % state.options.players,
  };
  if (!mayGoOn(after)) return after;
  // Going on only makes sense while the others are winning.
  const { players } = state.options;
  const can = teamOf(winning(after.trick, players).seat, players) !== teamOf(after.leader, players) && after.hands[after.leader].some((card) => cuts(card, after.trick, players));
  return can ? { ...after, turn: after.leader } : take(after);
}

export function view(state, seat) {
  const { hands, stock, seed, heap, ...open } = state;
  return { ...open, seat, hand: hands[seat], counts: hands.map((hand) => hand.length), left: stock.length };
}
