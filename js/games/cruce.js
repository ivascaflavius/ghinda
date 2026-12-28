// cruce.js
// The rules of Cruce. Four play in teams, and two or three each for
// themselves. With two there's a pack to draw from, and until it's gone any
// card may be played. Nothing here knows about the screen, the clock or
// Math.random(). Seats go round 0 (you), 1, 2 (your partner in four), 3.

import { DECK_24, POINTS, SUITS, cardOf, pointsOf, rankOf, strengthOf, suitOf } from '../deck.js';
import { createRandom } from '../random.js';
import { gather, pack } from './pack.js';

export const LEVEL = 33; // card points for one point of score
export const OPTIONS = {
  players: [4, 2, 3],
  target: [11, 5, 15, 21],
  bidAfter: [6, 3], // how many cards are seen before the bidding
  maxBid: [4, 6],
  mustBeat: [false, true], // "la iber": a higher card of the suit has to be played, if there is one
  callOn: ['lead', 'any'], // 'any': also when the pair's first card is played later in a trick
  leadByTwo: [false, true],
  onSnow: [false, true], // the trump may be one of the cards that weren't seen yet
  double: [false, true], // a hopeless hand may ask for a new deal, at twice the stake
  gathered: [false, true], // the pack is only gathered up between rounds
};
// The first of each, except that around Bihor it's played "la iber". The order
// above stays as it is, since games sent by link count on it.
export const DEFAULTS = { ...Object.fromEntries(Object.entries(OPTIONS).map(([name, values]) => [name, values[0]])), mustBeat: true };

export const teamOf = (seat, players = 4) => (players === 4 ? seat % 2 : seat);
const sizeOf = ({ options }) => options.players ?? 4; // games saved before there was a choice
const next = (seat, state) => (seat + 1) % sizeOf(state);
export const handOf = (players) => (players === 3 ? 8 : 6);
// Whether a suit has to be answered: always, except while two still draw.
export const strict = ({ stock, left }) => !(left ?? stock?.length);

const halfFirst = ({ bidAfter, onSnow }) => bidAfter === 3 || !!onSnow;
const NINES = (hand) => hand.filter((card) => rankOf(card) === '9').length;
/** Whether a hand is so poor that a new deal may be asked for. size: how many
 *  cards a whole one has. */
export const hopeless = (hand, size) => (hand.length === size && hand.reduce((sum, card) => sum + pointsOf(card), 0) < 15) || (hand.length === 3 && NINES(hand) === 3) || NINES(hand) === 4;
const MOST = 8; // times the usual, at most
export const mayDouble = ({ options, stake = 1, bids }, hand, seat) => !!options.double && stake < MOST && bids[seat] === null && hopeless(hand, handOf(bids.length));

function deal(state) {
  const cards = pack(DECK_24, state);
  const players = sizeOf(state);
  const size = handOf(players);
  const packet = size / 2;
  const hands = Array.from({ length: players }, () => []);
  // In two packets each, starting after the dealer.
  cards.slice(0, players * size).forEach((card, i) => hands[(state.dealer + 1 + Math.floor(i / packet)) % players].push(card));
  return {
    ...state,
    phase: 'bid',
    hands,
    stock: cards.slice(players * size),
    seen: halfFirst(state.options) ? packet : size,
    picking: false, // whoever won the bidding is choosing how to make the trump
    snow: null, // { seat, card } or 'look', once that was chosen
    turn: next(state.dealer, state),
    bids: hands.map(() => null),
    bidder: null,
    bid: 0,
    trump: null,
    trick: [],
    claimed: null, // { seat, cards }: who laid down all the rest at once
    tricks: [], // finished ones: { cards: [{ seat, card }], winner }
    calls: [], // { seat, suit, points }
    points: new Array(players === 4 ? 2 : players).fill(0),
    summary: null,
  };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => deal({ ...state, cut: at });

export function create(options = {}, seed = 1) {
  const all = { ...DEFAULTS, ...options };
  return deal({
    game: 'cruce', options: all, seed: seed >>> 0, dealNo: 0, cut: null,
    dealer: Math.floor(createRandom(seed)() * all.players), score: new Array(all.players === 4 ? 2 : all.players).fill(0), winner: null,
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

export function playable(hand, trick, trump, mustBeat = false, must = true) {
  if (!trick.length || !must) return hand;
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
  if (state.picking) return [{ type: 'look' }, ...state.hands[seat].slice(state.seen).map((_, value) => ({ type: 'snow', value }))];
  if (state.phase === 'bid') {
    const moves = [{ type: 'bid', value: 0 }];
    if (mayDouble(state, state.hands[seat].slice(0, state.seen), seat)) moves.push({ type: 'double' });
    for (let value = state.bid + 1; value <= state.options.maxBid; value++) moves.push({ type: 'bid', value });
    return moves;
  }
  const cards = playable(state.hands[seat], state.trick, state.trump, state.options.mustBeat, strict(state)).map((card) => ({ type: 'card', card }));
  return takesAll(state, state.hands[seat]) ? [...cards, { type: 'rest' }] : cards;
}

// The order in which a hand takes every trick that's left, whatever the others
// hold, or null. It goes by nothing but the cards everybody has seen, so
// offering it gives nothing away.
export function takesAll({ phase, trick, trump, tricks, stock, left }, hand) {
  if (phase !== 'play' || trick.length || !trump || hand.length < 2 || (stock?.length ?? left ?? 0)) return null;
  const out = new Set([...hand, ...tricks.flatMap(({ cards }) => cards.map((p) => p.card))]);
  const down = (cards, suit) => cards.filter((card) => suitOf(card) === suit).sort((a, b) => strengthOf(b) - strengthOf(a));
  const order = [];
  for (const suit of [trump, ...SUITS.filter((s) => s !== trump)]) {
    const theirs = down(DECK_24.filter((card) => !out.has(card)), suit);
    for (const card of down(hand, suit)) {
      if (theirs.length && strengthOf(theirs[0]) > strengthOf(card)) return null;
      order.push(card);
      theirs.pop(); // somebody has to follow, at the least with the lowest
    }
    if (suit === trump && theirs.length && order.length < hand.length) return null;
  }
  return order;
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
  if (seat !== state.dealer) return { ...after, turn: next(seat, state) };
  // The dealer speaks last.
  if (after.bidder === null) return { ...deal({ ...after, dealNo: state.dealNo + 1, cut: null, dealer: next(state.dealer, state) }), redealt: true };
  if (state.options.onSnow) return { ...after, picking: true, turn: after.bidder, redealt: false };
  return { ...after, phase: 'play', seen: handOf(sizeOf(state)), turn: after.bidder, redealt: false };
}

export function scoreDeal({ points, bidder, bid, stake = 1 }) {
  const made = points.map((p) => Math.floor(p / LEVEL));
  const team = teamOf(bidder, points.length === 2 ? 4 : points.length);
  const kept = made[team] >= bid;
  return { points, made, team, bid, kept, stake, change: made.map((m, i) => (i === team && !kept ? -bid : m) * stake) };
}

function winnerOf(score, { target, leadByTwo }) {
  const [a, b] = [...score].sort((x, y) => y - x);
  if (a < target || a === b) return null;
  if (leadByTwo && a - b < 2) return null;
  return score.indexOf(a);
}

function applyCard(state, card) {
  const seat = state.turn;
  const players = sizeOf(state);
  const call = callFor(state.hands[seat], card, state);
  const trump = state.trump ?? suitOf(card);
  const points = [...state.points];
  if (call) points[teamOf(seat, players)] += call.points;
  const after = {
    ...state, trump, points,
    hands: state.hands.map((hand, i) => (i === seat ? hand.filter((c) => c !== card) : hand)),
    calls: call ? [...state.calls, { seat, ...call }] : state.calls,
    trick: [...state.trick, { seat, card }],
    turn: next(seat, state),
  };
  if (after.trick.length < players) return after;
  const { seat: winner } = winning(after.trick, trump);
  points[teamOf(winner, players)] += after.trick.reduce((sum, play) => sum + pointsOf(play.card), 0);
  // Whoever took it draws first.
  const stock = [...(state.stock ?? [])];
  const hands = stock.length ? after.hands.map((hand, i) => [...hand, stock[(i - winner + players) % players]]) : after.hands;
  const done = { ...after, hands, stock: stock.slice(players), trick: [], tricks: [...state.tricks, { cards: after.trick, winner }], turn: winner };
  if (hands.some((hand) => hand.length)) return done;
  const summary = scoreDeal(done);
  const score = state.score.map((s, i) => s + summary.change[i]);
  return { ...done, phase: 'summary', summary, score, winner: winnerOf(score, state.options) };
}

// All of them down at once. The tricks are still played one by one, for the
// points: the others show a pair if they can, and give the least otherwise.
function applyRest(state) {
  const seat = state.turn;
  const cards = takesAll(state, state.hands[seat]);
  let now = state;
  for (const card of cards) {
    now = applyCard(now, card);
    while (now.phase === 'play' && now.trick.length) {
      const can = playable(now.hands[now.turn], now.trick, now.trump, now.options.mustBeat, strict(now));
      now = applyCard(now, can.find((c) => callFor(now.hands[now.turn], c, now)) ?? can.reduce((a, b) => (strengthOf(b) < strengthOf(a) ? b : a)));
    }
  }
  return { ...now, claimed: { seat, cards } };
}

export function apply(state, move) {
  const legal = legalMoves(state, state.turn).some((m) => m.type === move.type && m.value === move.value && m.card === move.card);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  if (move.type === 'bid') return applyBid(state, move.value);
  if (move.type === 'double') return { ...deal({ ...state, dealNo: state.dealNo + 1, cut: null, stake: (state.stake ?? 1) * 2 }), redealt: true };
  if (move.type === 'look' || move.type === 'snow') {
    const card = move.type === 'snow' ? state.hands[state.turn][state.seen + move.value] : null;
    return { ...state, picking: false, phase: 'play', seen: handOf(sizeOf(state)), trump: card && suitOf(card), snow: card ? { seat: state.turn, card } : 'look' };
  }
  if (move.type === 'card') return applyCard(state, move.card);
  if (move.type === 'rest') return applyRest(state);
  if (state.winner !== null) return { ...state, phase: 'over' };
  return deal({ ...state, dealNo: state.dealNo + 1, cut: null, heap: state.options.gathered ? gather(DECK_24, state, (seat) => teamOf(seat, sizeOf(state))) : null, dealer: next(state.dealer, state), redealt: false, stake: 1 });
}

// Everything somebody sitting at this place can see. The computer players get
// this and nothing else.
export function view(state, seat) {
  const { hands, seed, seen, stock, heap, ...open } = state;
  return { ...open, seat, seen, left: stock?.length ?? 0, hand: hands[seat].slice(0, seen), counts: hands.map((hand) => Math.min(hand.length, seen)) };
}

export const result = (state) => (state.phase === 'over' ? { winner: state.winner, score: state.score } : null);
export const TOTAL = Object.values(POINTS).reduce((a, b) => a + b) * 4; // 120
