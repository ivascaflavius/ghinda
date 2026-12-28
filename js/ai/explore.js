// ai/explore.js
// Shared by the games with a pack to draw from: guess where the hidden cards
// are, play the round to its end with simple habits, and take the choice that
// does best on average. Uses the real rules, so the two can't disagree.

import { shuffle } from '../random.js';
import { settle } from './temper.js';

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
// profile, near and look: who chooses, and what they go by between near ties
// (temper.js).
export function explore({ moves, profile = {}, near = 0, look = () => ({}), ...how }) {
  if (moves.length === 1) { if (profile.note) profile.note.doubt = null; return moves[0]; }
  return moves[settle(weighMoves({ moves, ...how }), profile, near || 1e-9, (i) => look(moves[i]))];
}

/** Somebody who isn't paying attention still doesn't throw any card at all:
 *  they forget what was played, and think of one way it might go. */
export const careless = (profile) => ({ ...profile, memorie: 0.1, tries: 1, slips: 0, careless: true });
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
