// american.js
// The rules of Șeptic american, the local Crazy Eights, for two to four.
// Nothing here knows about the screen, the clock or Math.random().

import { DECK_32, rankOf, suitOf, SUITS } from '../deck.js';
import { createRandom, mixSeed, shuffle } from '../random.js';
import { pack } from './pack.js';

export const OPTIONS = { players: [4, 2, 3], target: [15, 5, 10, 30], drawUntil: [false, true], aceSkips: [false, true], twosDraw: [false, true], sayLast: [false, true], sameRank: [false, true], toTheEnd: [false, true] };
export const DEFAULTS = { players: 4, target: 15, drawUntil: true, aceSkips: true, twosDraw: true, sayLast: false, sameRank: false, toTheEnd: false };
const HAND = 5;

export const teamOf = (seat) => seat;

function deal(state) {
  const { players } = state.options;
  const cards = pack(DECK_32, state);
  const top = cards[players * HAND];
  return {
    ...state,
    phase: 'play',
    hands: Array.from({ length: players }, (_, i) => cards.slice(i * HAND, (i + 1) * HAND)),
    stock: cards.slice(players * HAND + 1),
    pile: [{ seat: state.dealer, card: top }],
    suit: suitOf(top), // what's asked for, which a seven can change
    turn: (state.dealer + 1) % players,
    drawn: null, // the card just drawn, which may still be played
    choosing: false, // a seven is down and its suit is still to come
    passes: 0, // in a row
    owed: 0, // cards that the twos make the next one take
    said: false, // with sayLast: whoever's on turn has said that it's their last
    more: null, // with sameRank: the rank that may still be added in this turn
    run: 0, // cards played in this turn
    out: [], // with toTheEnd: who has got rid of their cards, the first one first
    pot: 0, // with toTheEnd: what the first one out gets
    forgot: null, // who has just been made to take a card for not saying it
    summary: null,
  };
}

// The same deal again, now that the pack was cut.
export const cut = (state, at) => deal({ ...state, cut: at });

export function create(options = {}, seed = 1) {
  const all = { ...DEFAULTS, ...options };
  return deal({
    game: 'american', options: all, seed: seed >>> 0, dealNo: 0, cut: null, n: 0,
    dealer: Math.floor(createRandom(seed)() * all.players), score: new Array(all.players).fill(0), winner: null,
  });
}

export const topOf = ({ pile }) => pile.at(-1).card;
export const fits = (card, { pile, suit }) => rankOf(card) === '7' || suitOf(card) === suit || rankOf(card) === rankOf(topOf({ pile }));
const canDraw = ({ stock, pile, left }) => (left ?? stock.length) > 0 || pile.length > 1;

export function movesFor(state, hand) {
  const moves = playsFor(state, hand);
  // Said before the last but one is played, or it's too late.
  return state.options.sayLast && !state.said && hand.length === 2 && moves.some((m) => m.type === 'card') ? [...moves, { type: 'last' }] : moves;
}
function playsFor(state, hand) {
  if (state.choosing) return SUITS.map((suit) => ({ type: 'suit', suit }));
  if (state.more) return [...hand.filter((card) => rankOf(card) === state.more).map((card) => ({ type: 'card', card })), { type: 'stop' }];
  // Another two passes it on, two cards heavier. Nothing else will do.
  if (state.owed) return [...hand.filter((card) => rankOf(card) === '2').map((card) => ({ type: 'card', card })), { type: 'draw' }];
  if (state.drawn) return [...(fits(state.drawn, state) ? [{ type: 'card', card: state.drawn }] : []), { type: 'pass' }];
  const cards = hand.filter((card) => fits(card, state)).map((card) => ({ type: 'card', card }));
  if (canDraw(state)) return [...cards, { type: 'draw' }];
  return cards.length ? cards : [{ type: 'pass' }];
}
export function legalMoves(state, seat) {
  if (state.phase === 'summary') return [{ type: 'next' }];
  if (state.phase === 'over' || state.turn !== seat) return [];
  return movesFor(state, state.hands[seat]);
}

function finish(state, winner) {
  const change = state.hands.map(() => 0);
  change[winner] = state.hands.reduce((sum, hand, i) => sum + (i === winner ? 0 : hand.length), 0);
  const score = state.score.map((s, i) => s + change[i]);
  return { ...state, phase: 'summary', drawn: null, choosing: false, more: null, run: 0, summary: { change, winner }, score, winner: score[winner] >= state.options.target ? winner : null };
}

// One card from the pack, shuffled again from what was played if it's empty.
function takeOne(state, seat) {
  let { stock, pile } = state;
  if (!stock.length) {
    stock = shuffle(pile.slice(0, -1).map((p) => p.card), createRandom(mixSeed(state.seed ^ 0x2f6e2b1, state.n)));
    pile = pile.slice(-1);
  }
  const [card, ...rest] = stock;
  if (!card) return { ...state, stock, pile };
  return { ...state, stock: rest, pile, hands: state.hands.map((hand, i) => (i === seat ? [...hand, card] : hand)) };
}

// Whoever plays after a seat, without those who are out. A game saved before
// anybody could be out doesn't know the word.
export const isOut = (state, seat) => !!state.out?.includes(seat);
export function nextTo(state, seat, steps = 1) {
  let at = seat;
  for (let left = steps; left;) {
    at = (at + 1) % state.options.players;
    if (!isOut(state, at)) left--;
  }
  return at;
}
const others = (state, seat) => state.options.players - (state.out ?? []).filter((s) => s !== seat).length - 1;
const goOn = (state, steps = 1) => ({ ...state, drawn: null, choosing: false, more: null, run: 0, said: false, turn: nextTo(state, state.turn, steps) });

// With toTheEnd: the first one out gets what the others still held then, as
// always, and the next ones a kernel for each of those left behind them.
function finishAll(state, order, pot) {
  const change = state.hands.map(() => 0);
  order.forEach((seat, i) => { change[seat] = i ? order.length - 1 - i : pot; });
  const score = state.score.map((s, i) => s + change[i]);
  const best = order.reduce((a, b) => (score[b] > score[a] ? b : a));
  return { ...state, phase: 'summary', drawn: null, choosing: false, more: null, run: 0, summary: { change, winner: order[0], order }, score, winner: score[best] >= state.options.target ? best : null };
}
const held = (state, except) => state.hands.reduce((sum, hand, i) => sum + (i === except ? 0 : hand.length), 0);

// What the cards of a turn bring, once no more are added to them.
function settle(state, seat) {
  const rank = rankOf(topOf(state));
  const { options, run } = state;
  let now = { ...state, more: null };
  if (options.sayLast && !state.said && now.hands[seat].length === 1) now = { ...takeOne(now, seat), forgot: seat };
  if (rank === '7') return { ...now, choosing: true };
  if (options.twosDraw && rank === '2') return goOn({ ...now, owed: (state.owed ?? 0) + 2 * run });
  return goOn(now, options.aceSkips && rank === 'as' ? 1 + waiting(state, seat, run) : 1);
}
// Each ace makes one more sit out, though never whoever played them. If they've
// just gone out themselves, somebody still has to play.
export const waiting = (state, seat, aces) => Math.min(aces, others(state, seat) - (isOut(state, seat) ? 1 : 0));

// With two there's nobody to go on with.
const goesOn = ({ options }) => options.toTheEnd && options.players > 2;

export function apply(state, move) {
  const legal = legalMoves(state, state.turn).some((m) => m.type === move.type && m.card === move.card && m.suit === move.suit);
  if (!legal) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
  const seat = state.turn;
  const s = { ...state, n: state.n + 1, forgot: null };
  if (move.type === 'next') {
    if (state.winner !== null) return { ...s, phase: 'over' };
    return deal({ ...s, dealNo: state.dealNo + 1, cut: null, dealer: (state.dealer + 1) % state.options.players });
  }
  if (move.type === 'last') return { ...s, said: true };
  if (move.type === 'stop') return settle(s, seat);
  if (move.type === 'suit') return goOn({ ...s, suit: move.suit });
  if (move.type === 'pass') {
    const now = goOn({ ...s, passes: state.passes + 1 });
    const out = state.out ?? [];
    if (now.passes < state.options.players - out.length || canDraw(now)) return now;
    // Nobody can do anything: the fewest cards win.
    const counts = state.hands.map((hand) => hand.length);
    if (!goesOn(state)) return finish(s, counts.indexOf(Math.min(...counts)));
    const order = [...out, ...counts.map((_, i) => i).filter((i) => !out.includes(i)).sort((a, b) => counts[a] - counts[b])];
    return finishAll(s, order, out.length ? state.pot : held(state, order[0]));
  }
  if (move.type === 'draw') {
    if (state.owed) {
      let after = s;
      for (let i = 0; i < state.owed; i++) after = takeOne(after, seat);
      return goOn({ ...after, owed: 0, passes: 0 });
    }
    const after = takeOne({ ...s, n: state.n }, seat);
    after.n = s.n;
    const card = after.hands[seat].at(-1);
    if (fits(card, after)) return { ...after, drawn: card };
    return state.options.drawUntil && canDraw(after) ? after : goOn({ ...after, passes: 0 });
  }
  const { card } = move;
  const after = {
    ...s, passes: 0, drawn: null, run: (state.run ?? 0) + 1, suit: suitOf(card), pile: [...state.pile, { seat, card }],
    hands: state.hands.map((hand, i) => (i === seat ? hand.filter((c) => c !== card) : hand)),
  };
  if (!after.hands[seat].length) {
    if (!goesOn(state)) return finish(after, seat);
    const out = [...(state.out ?? []), seat];
    const now = { ...after, out, pot: out.length === 1 ? held(after, seat) : state.pot };
    const last = after.hands.findIndex((_, i) => !out.includes(i));
    return out.length === state.options.players - 1 ? finishAll(now, [...out, last], now.pot) : settle(now, seat);
  }
  if (state.options.sameRank && after.hands[seat].some((c) => rankOf(c) === rankOf(card))) return { ...after, more: rankOf(card) };
  return settle(after, seat);
}

export function view(state, seat) {
  const { hands, stock, seed, drawn, ...open } = state;
  return { ...open, seat, drawn: state.turn === seat ? drawn : null, hand: hands[seat], counts: hands.map((hand) => hand.length), left: stock.length, ...(state.phase === 'summary' ? { shown: hands } : {}) };
}
