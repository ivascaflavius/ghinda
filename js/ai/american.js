// ai/american.js
// How the others play Șeptic american. They only receive view().

import { DECK_32, rankOf, suitOf } from '../deck.js';
import * as Rules from '../games/american.js';
import { careless, explore, unseen } from './explore.js';

const count = (hand, suit) => hand.filter((card) => suitOf(card) === suit && rankOf(card) !== '7').length;

function habit(state, random) {
  const hand = state.hands[state.turn];
  const moves = Rules.movesFor(state, hand);
  if (moves.at(-1).type === 'last') return moves.at(-1);
  if (moves.length === 1) return moves[0];
  if (state.more) return moves[0]; // the more, the better
  if (state.owed) return moves[0]; // pass it on
  if (moves[0].type === 'suit') return moves.reduce((a, b) => (count(hand, b.suit) > count(hand, a.suit) ? b : a));
  const cards = moves.filter((m) => m.type === 'card');
  if (!cards.length || random() < 0.05) return moves[Math.floor(random() * moves.length)];
  const plain = cards.filter((m) => rankOf(m.card) !== '7');
  if (!plain.length) return cards[0];
  // Stay with the suit there's most of.
  return plain.reduce((a, b) => (count(hand, suitOf(b.card)) > count(hand, suitOf(a.card)) ? b : a));
}

// A seven, or whatever does something to the next one.
function look(view, { type, card, suit }) {
  const { hand, counts, seat, options } = view;
  if (type !== 'card') return { stop: type === 'stop', high: type === 'suit' ? count(hand, suit) / 5 : 0, rich: 0 };
  const rank = rankOf(card);
  const next = counts[Rules.nextTo(view, seat)];
  return { high: count(hand, suitOf(card)) / 5, rich: 0, seven: rank === '7', special: (rank === 'as' && options.aceSkips) || (rank === '2' && options.twosDraw), takes: next <= 2, late: 1 - Math.min(...counts.filter((_, i) => !Rules.isOut(view, i))) / 5 };
}

export function chooseMove(view, profile, random) {
  const { seat } = view;
  let moves = Rules.movesFor(view, view.hand);
  // They say it's their last, unless it slips their mind.
  if (moves.at(-1).type === 'last') {
    if (random() > 0.05 + profile.slips) return moves.at(-1);
    moves = moves.slice(0, -1);
  }
  if (moves.some((m) => m.type === 'card')) moves = moves.filter((m) => m.type !== 'draw');
  const now = random() < profile.slips ? careless(profile) : profile;
  const guess = () => {
    const free = unseen(DECK_32, { ...view, tricks: [], trick: [] }, view.pile.map((p) => p.card), now, random, () => true);
    const hands = view.counts.map((n, i) => (i === seat ? view.hand : free.splice(0, n)));
    // The seed only matters if the pack is shuffled again.
    // left is what the table shows. Here the pack itself is what counts.
    return { ...view, left: undefined, hands, stock: free, seed: Math.floor(random() * 2 ** 31) };
  };
  return explore({
    moves, profile, near: 0.4, look: (move) => look(view, move), tries: Math.ceil(now.tries * 0.3), guess, rules: Rules, habit, random,
    value: ({ summary: { change } }) => change[seat] * 1.3 - change.reduce((a, b) => a + b),
  });
}
