// cruce.js
// The rules of Cruce for four. Nothing here knows about the screen, the clock
// or Math.random(). Seats go round 0 (you), 1, 2 (your partner), 3.

import { DECK_24, POINTS, cardOf, pointsOf, rankOf, strengthOf, suitOf } from '../deck.js';
import { createRandom } from '../random.js';
import { pack } from './pack.js';

export const LEVEL = 33; // card points for one point of score
export const OPTIONS = {
  target: [11, 15, 21],
  bidAfter: [6, 3], // how many cards are seen before the bidding
  maxBid: [4, 6],
  mustBeat: [false, true],
  callOn: ['lead', 'any'], // 'any': also when the pair's first card is played later in a trick
  leadByTwo: [false, true],
};
export const DEFAULTS = Object.fromEntries(Object.entries(OPTIONS).map(([name, values]) => [name, values[0]]));

export const teamOf = (seat) => seat % 2;
const next = (seat) => (seat + 1) % 4;

function deal(state) {
  const cards = pack(DECK_24, state);
  const hands = [[], [], [], []];
  // Three at a time, twice round, starting after the dealer.
  cards.forEach((card, i) => hands[(state.dealer + 1 + Math.floor(i / 3)) % 4].push(card));
  return {
    ...state,
    phase: 'bid',
    hands,
    seen: state.options.bidAfter,
    turn: next(state.dealer),
    bids: [null, null, null, null],
    bidder: null,
    bid: 0,
    trump: null,
    trick: [],
    tricks: [], // finished ones: { cards: [{ seat, card }], winner }
    calls: [], // { seat, suit, points }
    points: [0, 0],
    summary: null,
  };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => deal({ ...state, cut: at });

export function create(options = {}, seed = 1) {
  return deal({
    game: 'cruce', options: { ...DEFAULTS, ...options }, seed: seed >>> 0, dealNo: 0, cut: null,
    dealer: Math.floor(createRandom(seed)() * 4), score: [0, 0], winner: null,
  });
}

// The card that is winning a trick so far.
export function winning(trick, trump) {
  return trick.reduce((best, play) => {
    if (!best) return play;
    const same = suitOf(play.card) === suitOf(best.card);
    if (same) return strengthOf(play.card) > strengthOf(best.card) ? play : best;
    return suitOf(play.card) === trump ? play : best;
  }, null);
}

export function playable(hand, trick, trump, mustBeat = false) {
  if (!trick.length) return hand;
  const asked = suitOf(trick[0].card);
  const best = winning(trick, trump).card;
  const higher = (cards) => {
    if (!mustBeat) return cards;
    const over = cards.filter((card) => suitOf(card) === suitOf(best) && strengthOf(card) > strengthOf(best));
    return over.length ? over : cards;
  };
  const same = hand.filter((card) => suitOf(card) === asked);
  if (same.length) return higher(same);
  const trumps = hand.filter((card) => suitOf(card) === trump);
  if (trumps.length) return higher(trumps);
  return hand;
}

export function legalMoves(state, seat) {
  if (state.phase === 'summary') return [{ type: 'next' }];
  if (state.phase === 'over' || state.turn !== seat) return [];
  if (state.phase === 'bid') {
    const moves = [{ type: 'bid', value: 0 }];
    for (let value = state.bid + 1; value <= state.options.maxBid; value++) moves.push({ type: 'bid', value });
    return moves;
  }
  return playable(state.hands[seat], state.trick, state.trump, state.options.mustBeat).map((card) => ({ type: 'card', card }));
}

// The pair a card belongs to, if the hand still holds the other half.
export function callFor(hand, card, { trick, trump, options, calls }) {
  const other = { 4: '3', 3: '4' }[rankOf(card)];
  if (!other || (options.callOn === 'lead' && trick.length)) return null;
  const suit = suitOf(card);
  if (!hand.includes(cardOf(suit, other)) || calls.some((call) => call.suit === suit)) return null;
  return { suit, points: suit === (trump ?? suit) ? 40 : 20 };
}

function applyBid(state, value) {
  const seat = state.turn;
  const bids = state.bids.map((bid, i) => (i === seat ? value : bid));
  const after = { ...state, bids, ...(value > state.bid ? { bid: value, bidder: seat } : {}) };
  if (seat !== state.dealer) return { ...after, turn: next(seat) };
  // The dealer speaks last.
  if (after.bidder === null) return { ...deal({ ...after, dealNo: state.dealNo + 1, cut: null, dealer: next(state.dealer) }), redealt: true };
  return { ...after, phase: 'play', seen: 6, turn: after.bidder, redealt: false };
}

export function scoreDeal({ points, bidder, bid }) {
  const made = points.map((p) => Math.floor(p / LEVEL));
  const team = teamOf(bidder);
  const kept = made[team] >= bid;
  return { points, made, team, bid, kept, change: made.map((m, i) => (i === team && !kept ? -bid : m)) };
}

function winnerOf(score, { target, leadByTwo }) {
  const [a, b] = score;
  if (Math.max(a, b) < target || a === b) return null;
  if (leadByTwo && Math.abs(a - b) < 2) return null;
  return a > b ? 0 : 1;
}

function applyCard(state, card) {
  const seat = state.turn;
  const call = callFor(state.hands[seat], card, state);
  const trump = state.trump ?? suitOf(card);
  const points = [...state.points];
  if (call) points[teamOf(seat)] += call.points;
  const after = {
    ...state, trump, points,
    hands: state.hands.map((hand, i) => (i === seat ? hand.filter((c) => c !== card) : hand)),
    calls: call ? [...state.calls, { seat, ...call }] : state.calls,
    trick: [...state.trick, { seat, card }],
    turn: next(seat),
  };
  if (after.trick.length < 4) return after;
  const { seat: winner } = winning(after.trick, trump);
  points[teamOf(winner)] += after.trick.reduce((sum, play) => sum + pointsOf(play.card), 0);
  const done = { ...after, trick: [], tricks: [...state.tricks, { cards: after.trick, winner }], turn: winner };
  if (done.tricks.length < 6) return done;
  const summary = scoreDeal(done);
  const score = state.score.map((s, i) => s + summary.change[i]);
  return { ...done, phase: 'summary', summary, score, winner: winnerOf(score, state.options) };
}

export function apply(state, move) {
  const legal = legalMoves(state, state.turn).some((m) => m.type === move.type && m.value === move.value && m.card === move.card);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  if (move.type === 'bid') return applyBid(state, move.value);
  if (move.type === 'card') return applyCard(state, move.card);
  if (state.winner !== null) return { ...state, phase: 'over' };
  return deal({ ...state, dealNo: state.dealNo + 1, cut: null, dealer: next(state.dealer), redealt: false });
}

// Everything somebody sitting at this place can see. The computer players get
// this and nothing else.
export function view(state, seat) {
  const { hands, seed, seen, ...open } = state;
  return { ...open, seat, seen, hand: hands[seat].slice(0, seen), counts: hands.map((hand) => Math.min(hand.length, seen)) };
}

export const result = (state) => (state.phase === 'over' ? { winner: state.winner, score: state.score } : null);
export const TOTAL = Object.values(POINTS).reduce((a, b) => a + b) * 4; // 120
