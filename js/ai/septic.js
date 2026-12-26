// ai/septic.js
// How the others play Șeptic. They only receive view().

import { DECK_32, rankOf } from '../deck.js';
import * as Rules from '../games/septic.js';
import { explore, unseen } from './explore.js';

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

export function chooseMove(view, profile, random) {
  const moves = legalMoves({ ...view, hands: { [view.seat]: view.hand } }, view.seat);
  if (random() < profile.slips) return moves[Math.floor(random() * moves.length)];
  // Two cards of the same rank are the same choice.
  const different = moves.filter((move, i) => moves.findIndex((m) => m.type === move.type && (!m.card || rankOf(m.card) === rankOf(move.card))) === i);
  const { players } = view.options;
  const mine = teamOf(view.seat, players);
  const others = (points) => Math.max(...points.filter((_, i) => i !== mine));
  const guess = () => {
    const free = unseen(players === 3 ? DECK_30 : DECK_32, view, [], profile, random, (card) => worth(card) || isSeven(card));
    const hands = view.counts.map((n, seat) => (seat === view.seat ? view.hand : free.splice(0, n)));
    return { ...view, hands, stock: free.slice(0, view.left) };
  };
  return explore({
    moves: different, tries: Math.ceil(profile.tries * 0.4), guess, rules: Rules, habit, random,
    value: ({ summary: { points } }) => Math.sign(points[mine] - others(points)) * 2 + (points[mine] - others(points)) / 4,
  });
}
