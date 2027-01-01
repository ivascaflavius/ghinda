// locks.js
// Încuietori: the end of a round with every card face up, and something to
// reach: of Cruce and Șeptic in four, with a partner, and of Șaizeci și șase in
// two. The others always give the best there is, so what opens one opens it for
// certain. Pure: nothing about the screen.

import { pointsOf, strengthOf } from './deck.js';
import { playable, winning } from './games/cruce.js';
import * as Septic from './games/septic.js';
import * as Sixty from './games/saizecisase.js';

export const STOP = 'stop'; // at Șeptic, whoever began the trick goes no further
const cards = (hands) => hands.flat();
// What differs: the cards that may be given, who has the trick, what a card is
// worth, and what else may still bring points to a side.
const GAMES = {
  cruce: { worth: pointsOf, legal: ({ hands, trick, trump, turn }) => playable(hands[turn], trick, trump), best: ({ trick, trump }) => winning(trick, trump).seat },
  septic: {
    worth: Septic.worth, best: ({ trick }) => Septic.winning(trick, 4).seat,
    legal: ({ hands, trick, turn }) => (goesOn(trick) ? [STOP, ...hands[turn].filter((card) => Septic.cuts(card, trick, 4))] : hands[turn]),
  },
  saizecisase: {
    worth: pointsOf, best: ({ trick, trump }) => Sixty.winning(trick, trump).seat, last: Sixty.LAST,
    legal: ({ hands, trick, trump, turn }) => Sixty.playable(hands[turn], trick, trump, true),
    call: ({ hands, trick, trump, turn }, card) => Sixty.callFor(hands[turn], card, { trick, trump }),
  },
};
const goesOn = (trick) => trick.length > 0 && trick.length % 4 === 0;
const rulesOf = ({ game = 'cruce' }) => GAMES[game];

// goal: { what: 'all' } every trick, { what: 'last' } the last one, or
// { what: 'points', n } so many points from the cards that are left.
export const start = ({ game = 'cruce', hands, trump = null, turn, goal }) => ({ game, hands, trump, turn, goal, trick: [], tricks: [], got: 0, lost: 0, called: null });

/** What whoever's on turn may do: cards, and STOP where that's a choice. */
export const legal = (state) => (state.hands[state.turn].length || state.trick.length ? rulesOf(state).legal(state) : []);

function take(state) {
  const { worth, best, last = 0 } = rulesOf(state);
  const winner = best(state);
  const over = state.hands.every((hand) => !hand.length);
  const inside = state.trick.reduce((sum, p) => sum + worth(p.card), 0) + (over ? last : 0);
  const ours = winner % 2 === 0;
  return { ...state, trick: [], turn: winner, tricks: [...state.tricks, { cards: state.trick, winner }], got: state.got + (ours ? inside : 0), lost: state.lost + (ours ? 0 : 1) };
}

export function give(state, card) {
  if (card === STOP) return take({ ...state, called: null });
  const { turn, game } = state;
  const players = state.hands.length;
  const call = rulesOf(state).call?.(state, card) ?? null;
  const after = {
    ...state, called: call, got: state.got + (call && turn % 2 === 0 ? call.points : 0), turn: (turn + 1) % players,
    hands: state.hands.map((hand, i) => (i === turn ? hand.filter((c) => c !== card) : hand)), trick: [...state.trick, { seat: turn, card }],
  };
  if (after.trick.length % players) return after;
  // Going on only makes sense while the others are winning.
  const first = after.trick[0].seat;
  const on = game === 'septic' && GAMES.septic.best(after) % 2 !== first % 2 && after.hands[first].some((c) => Septic.cuts(c, after.trick, 4));
  return on ? { ...after, turn: first } : take(after);
}

/** true or false once it's settled, null while it isn't. */
export function outcome(state) {
  const { hands, trick, tricks, goal, got, lost } = state;
  const { worth, last = 0, call } = rulesOf(state);
  const over = !trick.length && hands.every((hand) => !hand.length);
  if (goal.what === 'all') return lost ? false : over ? true : null;
  if (goal.what === 'last') return over ? tricks.at(-1).winner % 2 === 0 : null;
  if (got >= goal.n) return true;
  // The most that could still come: every card, the last trick and every pair.
  const left = [...cards(hands), ...trick.map((p) => p.card)].reduce((sum, card) => sum + worth(card), 0) + (over ? 0 : last)
    + (call ? hands[0].reduce((sum, card) => sum + (call({ ...state, trick: [], turn: 0 }, card)?.points ?? 0) / 2, 0) : 0);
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
  const ways = legal(state);
  const options = [...ways.filter((c) => c === STOP), ...ways.filter((c) => c !== STOP).sort((a, b) => strengthOf(a) - strengthOf(b))];
  const ours = state.turn % 2 === 0;
  const good = options.filter((card) => canOpen(give(state, card), known) === ours);
  if (good.length) return good[0];
  if (ours) return options[0];
  const open = (card) => { const next = give(state, card); return next.turn === 0 && outcome(next) === null ? right(next, known).length / legal(next).length : 1; };
  return options.reduce((best, card) => (open(card) < open(best) ? card : best));
}
