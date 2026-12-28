// ai/saizecisase.js
// How the others play Sixty-six. They only receive view().

import { DECK_24, cardOf, pointsOf, strengthOf, suitOf } from '../deck.js';
import * as Rules from '../games/saizecisase.js';
import { careless, explore, unseen, weighMoves } from './explore.js';

const { callFor, legalMoves, winning } = Rules;

function habit(state, random) {
  const moves = legalMoves(state, state.turn).filter((m) => m.type === 'card');
  if (moves.length === 1 || random() < 0.1) return moves[Math.floor(random() * moves.length)];
  const { trick, trump, turn } = state;
  const players = state.hands.length;
  const hand = state.hands[turn];
  const cost = (card) => pointsOf(card) + (suitOf(card) === trump ? 9 : 0) + (callFor(hand, card, { trick: [], trump }) ? 8 : 0);
  const cheap = (list) => list.reduce((a, b) => (cost(b.card) < cost(a.card) ? b : a));
  if (!trick.length) {
    const call = moves.filter((m) => callFor(hand, m.card, state));
    if (call.length) return call.find((m) => suitOf(m.card) === trump) ?? call[0];
    if (state.closed || !state.stock.length) return moves.reduce((a, b) => (strengthOf(b.card) > strengthOf(a.card) ? b : a));
    return cheap(moves);
  }
  const over = moves.filter((m) => winning([...trick, { seat: turn, card: m.card }], trump).seat === turn);
  // The partner has it, and nobody's left to take it away.
  if (players === 4 && winning(trick, trump).seat % 2 === turn % 2 && trick.length === 3) return moves.reduce((a, b) => (pointsOf(b.card) > pointsOf(a.card) ? b : a));
  const plain = over.filter((m) => suitOf(m.card) !== trump);
  if (plain.length) return plain.reduce((a, b) => (pointsOf(b.card) > pointsOf(a.card) ? b : a));
  return over.length && trick.some((p) => pointsOf(p.card) >= 10) ? cheap(over) : cheap(moves);
}

export function chooseMove(view, profile, random) {
  const { seat } = view;
  const moves = legalMoves({ ...view, hands: Object.assign([], { [seat]: view.hand, length: view.counts.length }), stock: { length: view.left } }, seat);
  // There's nothing to lose by taking the higher trump.
  const swap = moves.find((m) => m.type === 'swap');
  if (swap && random() < profile.memorie + 0.2) return swap;
  const real = moves.filter((m) => m.type !== 'swap');
  const now = random() < profile.slips ? careless(profile) : profile;
  return explore({ moves: real, profile, near: 0.12, look: (move) => look(view, move), ...thinking(view, now, random) });
}
function look({ trick, trump, seat, tricks }, { type, card }) {
  if (type === 'close') return { close: true, high: 0, rich: 0, late: 0.5 };
  const takes = trick.length > 0 && winning([...trick, { seat, card }], trump).seat === seat;
  return { lead: !trick.length, high: (strengthOf(card) - 3) / 5, rich: pointsOf(card) / 11, trump: suitOf(card) === trump, takes, late: tricks.length / 12 };
}

/** For each card, how many points of score it brings on average. */
export const weighCards = (view, profile, random, cards) => weighMoves({ moves: cards.map((card) => ({ type: 'card', card })), ...thinking(view, profile, random), tries: 120 });

function thinking(view, profile, random) {
  const { seat, trump } = view;
  const players = view.counts.length;
  const played = new Set([...view.tricks.flatMap((t) => t.cards), ...view.trick].map((p) => p.card));
  // What the others have shown: half of a pair, the trump they swapped for, or
  // with four the card that lay open.
  const shown = view.counts.map(() => []);
  const show = (who, card) => { if (who !== seat && !played.has(card) && shown[who].length < view.counts[who] && !shown[who].includes(card)) shown[who].push(card); };
  view.calls.forEach((c) => ['4', '3'].forEach((rank) => show(c.seat, cardOf(c.suit, rank))));
  if (view.swapped) show(view.swapped.seat, view.swapped.card);
  if (players === 4) show(view.dealer, view.up);
  const guess = () => {
    const free = unseen(DECK_24, view, [...shown.flat(), ...(view.left ? [view.up] : [])], profile, random, (card) => pointsOf(card) >= 10 || suitOf(card) === trump);
    const hands = view.counts.map((n, i) => (i === seat ? view.hand : [...shown[i], ...free.splice(0, n - shown[i].length)]));
    return { ...view, hands, stock: view.left ? [...free.slice(0, view.left - 1), view.up] : [] };
  };
  const mine = Rules.teamOf(seat, players);
  const against = (list) => { const rest = list.filter((_, i) => i !== mine); return rest.reduce((a, b) => a + b) / rest.length; };
  return {
    tries: Math.ceil(profile.tries * 0.45), guess, rules: Rules, habit, random,
    value: ({ summary: { change, points } }) => change[mine] - against(change) + (points[mine] - against(points)) / 200,
    // Closing is for those with the nerve for it.
    bonus: (move) => (move.type === 'close' ? (profile.curaj - 0.6) * 0.5 : 0),
  };
}
