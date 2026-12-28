// ai/septic.js
// How the others play Șeptic. They only receive view().

import { DECK_32, rankOf } from '../deck.js';
import * as Rules from '../games/septic.js';
import { careless, explore, unseen, weighMoves } from './explore.js';

const { DECK_30, cuts, legalMoves, mayGoOn, teamOf, winning, worth } = Rules;
const isSeven = (card) => rankOf(card) === '7';

function habit(state, random) {
  const moves = legalMoves(state, state.turn);
  if (moves.length === 1 || random() < 0.1) return moves[Math.floor(random() * moves.length)];
  const { trick, turn } = state;
  const prize = trick.reduce((sum, { card }) => sum + worth(card), 0);
  if (mayGoOn(state)) return prize ? moves[1] : moves[0];
  const { players } = state.options;
  const hand = state.hands[turn];
  const cost = (card) => worth(card) * 3 + (isSeven(card) ? 4 : 0);
  const cheap = (cards) => ({ type: 'card', card: cards.reduce((a, b) => (cost(b) < cost(a) ? b : a)) });
  if (!trick.length) {
    // A card there are two of can be followed up.
    const twins = hand.filter((card) => !isSeven(card) && !worth(card) && hand.filter((c) => rankOf(c) === rankOf(card)).length > 1);
    return cheap(twins.length ? twins : hand);
  }
  const ours = teamOf(winning(trick, players).seat, players) === teamOf(turn, players);
  const over = hand.filter((card) => cuts(card, trick, players));
  if (!ours && prize && over.length) return cheap(over);
  if (ours) {
    const fat = hand.filter((card) => worth(card) && !cuts(card, trick, players));
    if (fat.length && random() < 0.7) return { type: 'card', card: fat[0] };
  }
  return cheap(hand);
}

// Two cards of the same rank are the same choice.
const same = (a, b) => a.type === b.type && (!a.card || rankOf(a.card) === rankOf(b.card));
const movesFor = (view) => legalMoves({ ...view, hands: { [view.seat]: view.hand } }, view.seat);

export function chooseMove(view, profile, random) {
  const moves = movesFor(view);
  const now = random() < profile.slips ? careless(profile) : profile;
  const different = moves.filter((move, i) => moves.findIndex((m) => same(m, move)) === i);
  // Sevens weigh as much as they do because the round is counted in few points.
  return explore({ moves: different, profile, near: 0.22, look: (move) => look(view, move), ...thinking(view, now, random) });
}
function look({ trick, options: { players }, seat, left }, { type, card }) {
  if (type === 'stop') return { stop: true, high: 0, rich: 0, late: left ? 0 : 1 };
  const best = trick.length ? winning(trick, players) : null;
  return { lead: !best, high: worth(card) ? 0.9 : 0.3, rich: worth(card), seven: isSeven(card), takes: !!best && cuts(card, trick, players), mate: !!best && teamOf(best.seat, players) === teamOf(seat, players), late: left ? 0.3 : 0.8 };
}

/** For each move, how likely it is to take the round. A round that nobody
 *  takes counts as half. */
export function chances(view, profile, random) {
  const all = movesFor(view);
  const moves = all.filter((move, i) => all.findIndex((m) => same(m, move)) === i);
  const mine = teamOf(view.seat, view.options.players);
  const value = ({ summary: { change } }) => (change[mine] ? 1 : change.some(Boolean) ? 0 : 0.5);
  return { moves, worth: weighMoves({ moves, ...thinking(view, profile, random), tries: 160, value }), same };
}

function thinking(view, profile, random) {
  const { players } = view.options;
  const mine = teamOf(view.seat, players);
  const others = (points) => Math.max(...points.filter((_, i) => i !== mine));
  const guess = () => {
    const free = unseen(players === 3 ? DECK_30 : DECK_32, view, [], profile, random, (card) => worth(card) || isSeven(card));
    const hands = view.counts.map((n, seat) => (seat === view.seat ? view.hand : free.splice(0, n)));
    return { ...view, hands, stock: free.slice(0, view.left) };
  };
  return {
    tries: Math.ceil(profile.tries * 0.4), guess, rules: Rules, habit, random,
    value: ({ summary: { points } }) => Math.sign(points[mine] - others(points)) * 2 + (points[mine] - others(points)) / 4,
  };
}
