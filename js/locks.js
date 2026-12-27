// locks.js
// Încuietori: the end of a round of Cruce with every card face up, and
// something to reach. The other three always give the best there is, so what
// opens one opens it for certain. Pure: nothing about the screen.

import { pointsOf, strengthOf } from './deck.js';
import { playable, winning } from './games/cruce.js';

// goal: { what: 'all' } every trick, { what: 'last' } the last one, or
// { what: 'points', n } so many points from the cards that are left.
export const start = ({ hands, trump, turn, goal }) => ({ hands, trump, turn, goal, trick: [], tricks: [], got: 0, lost: 0 });

export const legal = ({ hands, trick, trump, turn }) => (hands[turn].length ? playable(hands[turn], trick, trump) : []);

export function give(state, card) {
  const { turn, trump } = state;
  const hands = state.hands.map((hand, i) => (i === turn ? hand.filter((c) => c !== card) : hand));
  const trick = [...state.trick, { seat: turn, card }];
  if (trick.length < 4) return { ...state, hands, trick, turn: (turn + 1) % 4 };
  const { seat: winner } = winning(trick, trump);
  const worth = trick.reduce((sum, p) => sum + pointsOf(p.card), 0);
  const ours = winner % 2 === 0;
  return { ...state, hands, trick: [], turn: winner, tricks: [...state.tricks, { cards: trick, winner }], got: state.got + (ours ? worth : 0), lost: state.lost + (ours ? 0 : 1) };
}

/** true or false once it's settled, null while it isn't. */
export function outcome({ hands, trick, tricks, goal, got, lost }) {
  const over = !trick.length && hands.every((hand) => !hand.length);
  if (goal.what === 'all') return lost ? false : over ? true : null;
  if (goal.what === 'last') return over ? tricks.at(-1).winner % 2 === 0 : null;
  if (got >= goal.n) return true;
  const left = [...hands.flat(), ...trick.map((p) => p.card)].reduce((sum, card) => sum + pointsOf(card), 0);
  return got + left < goal.n ? false : null;
}

/** Whether it can still be opened, whatever the other two do. */
export function canOpen(state, known = new Map()) {
  const now = outcome(state);
  if (now !== null) return now;
  const key = `${state.hands.map((hand) => hand.join()).join('/')}|${state.trick.map((p) => p.card).join()}|${state.turn}|${state.got}`;
  if (known.has(key)) return known.get(key);
  const ours = state.turn % 2 === 0;
  const open = legal(state)[ours ? 'some' : 'every']((card) => canOpen(give(state, card), known));
  known.set(key, open);
  return open;
}

/** The cards that keep it possible. */
export const right = (state, known) => legal(state).filter((card) => canOpen(give(state, card), known));

/** What one of the others gives. Against the player, whatever leaves them the
 *  fewest ways out; the partner never spoils it. */
export function answer(state, known = new Map()) {
  const cards = [...legal(state)].sort((a, b) => strengthOf(a) - strengthOf(b));
  const ours = state.turn % 2 === 0;
  const good = cards.filter((card) => canOpen(give(state, card), known) === ours);
  if (good.length) return good[0];
  if (ours) return cards[0];
  const ways = (card) => { const next = give(state, card); return next.turn === 0 && outcome(next) === null ? right(next, known).length / legal(next).length : 1; };
  return cards.reduce((best, card) => (ways(card) < ways(best) ? card : best));
}
