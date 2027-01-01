// review.js
// A finished round told again, one trick after the other. Only for a round
// that's over: until then what was played is for each to remember.

import { rankOf, suitOf } from './deck.js';

/** [{ cards, winner, worth, bonus, calls, points }]: worth is what was in the
 *  trick, bonus what the last one adds in 66, calls the pairs shown during it,
 *  points what each side had after it. A call can end the round of 66 in the
 *  middle of a trick, which then has no winner. LAST: what the last trick adds,
 *  in the game where calls also wait for a first trick. */
export function retell(state, { teamOf, worth, LAST = 0 }, players) {
  const points = state.points.map(() => 0);
  const waiting = state.points.map(() => 0); // a call counts once its side has a trick
  const left = [...(state.calls ?? [])];
  const has = new Set();
  const all = [...state.tricks, ...(state.trick.length ? [{ cards: state.trick, winner: null }] : [])];
  return all.map(({ cards, winner }, at) => {
    const calls = [];
    cards.forEach(({ seat, card }) => {
      // It's made as the first card of the pair is played.
      const i = left.findIndex((call) => call.seat === seat && call.suit === suitOf(card) && ['4', '3'].includes(rankOf(card)));
      if (i >= 0) { const [call] = left.splice(i, 1); calls.push(call); waiting[teamOf(seat, players)] += call.points; }
    });
    const inside = winner === null ? 0 : cards.reduce((sum, { card }) => sum + worth(card), 0);
    const bonus = LAST && winner !== null && at === all.length - 1 && !state.closed && !state.hands[0].length ? LAST : 0;
    if (winner !== null) {
      const side = teamOf(winner, players);
      points[side] += inside + bonus;
      has.add(side);
    }
    waiting.forEach((n, i) => { if (!LAST || has.has(i)) { points[i] += n; waiting[i] = 0; } });
    return { cards, winner, worth: inside, bonus, calls, points: [...points] };
  });
}
