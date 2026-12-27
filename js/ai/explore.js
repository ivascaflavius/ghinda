// ai/explore.js
// Shared by the games with a pack to draw from: guess where the hidden cards
// are, play the round to its end with simple habits, and take the choice that
// does best on average. Uses the real rules, so the two can't disagree.

import { shuffle } from '../random.js';

// The cards this player hasn't seen, or has forgotten.
export function unseen(deck, view, known, profile, random, big) {
  const gone = new Set([...view.hand, ...known, ...view.trick.map((p) => p.card)]);
  view.tricks.forEach(({ cards }, i) => cards.forEach(({ card }) => {
    if (i >= view.tricks.length - 1 || random() < profile.memorie + (big(card) ? 0.25 : 0)) gone.add(card);
  }));
  return shuffle(deck.filter((card) => !gone.has(card)), random);
}

// guess() -> a whole state; habit(state, random) -> a move; value(state) -> how
// good the finished round is.
export function explore({ moves, ...how }) {
  if (moves.length === 1) return moves[0];
  const totals = weighMoves({ moves, ...how });
  return moves[totals.indexOf(Math.max(...totals))];
}
/** How well each move does on average. */
export function weighMoves({ moves, tries, guess, rules, habit, value, random, bonus = () => 0 }) {
  const totals = moves.map((move) => bonus(move) * tries);
  for (let i = 0; i < tries; i++) {
    const start = guess();
    moves.forEach((move, k) => {
      let state = rules.apply(start, move);
      while (state.phase === 'play') state = rules.apply(state, habit(state, random));
      totals[k] += value(state);
    });
  }
  return totals.map((sum) => sum / tries);
}
