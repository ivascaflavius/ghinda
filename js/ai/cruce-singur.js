// ai/cruce-singur.js
// How the others play Cruce when there are two or three, each for themselves.
// They only receive view().

import { DECK_24, SUITS, cardOf, pointsOf, strengthOf, suitOf } from '../deck.js';
import * as Rules from '../games/cruce.js';
import { careless, explore, unseen, weighMoves } from './explore.js';

const { LEVEL, callFor, legalMoves, winning } = Rules;

function habit(state, random) {
  // In a guess some cards may be there twice, so nobody can be sure of the rest.
  const moves = legalMoves(state, state.turn).filter((m) => m.type !== 'rest');
  if (moves.length === 1 || random() < 0.08) return moves[Math.floor(random() * moves.length)];
  const { trick, trump, turn } = state;
  const hand = state.hands[turn];
  const free = !!state.stock.length;
  const cost = (card) => pointsOf(card) * 2 + (suitOf(card) === trump ? 9 : 0) + (free && callFor(hand, card, { ...state, trick: [] }) ? 9 : 0) + strengthOf(card) / 10;
  const cheap = (list) => list.reduce((a, b) => (cost(b.card) < cost(a.card) ? b : a));
  if (!trick.length) {
    const call = moves.filter((m) => callFor(hand, m.card, state));
    if (call.length) return call.find((m) => suitOf(m.card) === trump) ?? call[0];
    const aces = moves.filter((m) => strengthOf(m.card) === 8);
    return !free && aces.length ? aces[0] : cheap(moves);
  }
  const over = moves.filter((m) => winning([...trick, { seat: turn, card: m.card }], trump).seat === turn);
  const plain = over.filter((m) => suitOf(m.card) !== trump);
  if (plain.length) return plain.reduce((a, b) => (pointsOf(b.card) > pointsOf(a.card) ? b : a));
  return over.length && trick.some((p) => pointsOf(p.card) >= 10) ? cheap(over) : cheap(moves);
}

// Where the hidden cards might be: those that were called belong to whoever
// called them, and somebody who once had none of a suit still has none.
function guesser(view, profile, random) {
  const { seat, counts, trump } = view;
  const played = new Set([...view.tricks.flatMap((t) => t.cards), ...view.trick].map((p) => p.card));
  const holds = counts.map(() => []);
  view.calls.forEach((c) => {
    if (c.seat !== seat) ['4', '3'].map((rank) => cardOf(c.suit, rank)).filter((card) => !played.has(card)).forEach((card) => holds[c.seat].push(card));
  });
  // The trump that was made without looking lay there for everybody to see.
  const { snow } = view;
  if (snow?.card && snow.seat !== seat && !played.has(snow.card) && !holds[snow.seat].includes(snow.card)) holds[snow.seat].push(snow.card);
  const none = counts.map(() => new Set());
  if (counts.length === 3) {
    [...view.tricks.map((t) => t.cards), view.trick].forEach((cards) => cards.forEach((p) => {
      const asked = suitOf(cards[0].card);
      if (suitOf(p.card) === asked || random() > profile.memorie) return;
      none[p.seat].add(asked);
      if (suitOf(p.card) !== trump) none[p.seat].add(trump);
    }));
  }
  return () => {
    const free = unseen(DECK_24, view, holds.flat(), profile, random, (card) => pointsOf(card) >= 10 || suitOf(card) === trump);
    const hands = counts.map((n, i) => {
      // While bidding on three cards, one's own others are still hidden.
      const hand = i === seat ? [...view.hand] : holds[i].slice(0, n);
      const fits = free.filter((card) => !none[i].has(suitOf(card)));
      while (hand.length < n && free.length) {
        const card = fits.shift() ?? free[0];
        free.splice(free.indexOf(card), 1);
        hand.push(card);
      }
      return hand;
    });
    // left is what the table shows. Here the pack itself is what counts.
    return { ...view, left: undefined, hands, stock: free.slice(0, view.left) };
  };
}

function bidFor(view, profile, random) {
  const full = Rules.handOf(view.counts.length);
  const guess = guesser({ ...view, counts: view.counts.map(() => full) }, profile, random);
  const tries = Math.max(8, Math.ceil(profile.tries * 0.4));
  let best = null;
  SUITS.forEach((suit) => {
    const own = view.hand.filter((card) => suitOf(card) === suit);
    if (!own.length) return;
    const made = [];
    for (let i = 0; i < tries; i++) {
      const start = guess();
      const pair = start.hands[view.seat].find((card) => suitOf(card) === suit && callFor(start.hands[view.seat], card, { ...view, trick: [], trump: suit }));
      const lead = pair ?? own.reduce((a, b) => (strengthOf(b) > strengthOf(a) ? b : a));
      let state = Rules.apply({ ...start, phase: 'play', seen: full, turn: view.seat, bidder: view.seat, bid: 1 }, { type: 'card', card: lead });
      while (state.phase === 'play') state = Rules.apply(state, habit(state, random));
      made.push(Math.floor(state.points[view.seat] / LEVEL));
    }
    const mean = made.reduce((a, b) => a + b) / made.length;
    if (!best || mean > best.mean) best = { mean, made };
  });
  const sure = 0.74 - 0.24 * profile.curaj;
  let bid = 0;
  for (let value = view.bid + 1; value <= view.options.maxBid; value++) if (best.made.filter((m) => m >= value).length / best.made.length >= sure) bid = value;
  // The last to speak has nobody left to outbid.
  return bid && view.seat === view.dealer ? view.bid + 1 : bid;
}

export function chooseAlone(view, profile, random) {
  if (view.phase === 'bid') return { type: 'bid', value: bidFor(view, profile, random) };
  const moves = Rules.playable(view.hand, view.trick, view.trump, view.options.mustBeat, Rules.strict(view)).map((card) => ({ type: 'card', card }));
  const now = random() < profile.slips ? careless(profile) : profile;
  return explore({ moves, profile, near: 0.15, look: ({ card }) => look(view, card), ...thinking(view, now, random) });
}
function look({ trick, trump, seat, tricks }, card) {
  const best = trick.length ? winning(trick, trump) : null;
  return { lead: !best, high: (strengthOf(card) - 3) / 5, rich: pointsOf(card) / 11, trump: suitOf(card) === trump, takes: !!best && winning([...trick, { seat, card }], trump).seat === seat, late: tricks.length / 9 };
}

/** How well each of these cards does on average, in points of score. */
export const weighAlone = (view, profile, random, can) => weighMoves({ moves: can.map((card) => ({ type: 'card', card })), ...thinking(view, profile, random) });

function thinking(view, profile, random) {
  return {
    tries: Math.ceil(profile.tries * 0.35), guess: guesser(view, profile, random), rules: Rules, habit, random,
    value: ({ points, summary: { change } }) => {
      const others = (list) => (list.reduce((a, b) => a + b) - list[view.seat]) / (list.length - 1);
      return change[view.seat] - others(change) + (points[view.seat] - others(points)) / 60;
    },
  };
}
