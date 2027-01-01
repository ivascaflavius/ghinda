// hindsight/saizecisase.js
// Sixty-six, as Hans goes over it again.

import * as Rules from '../games/saizecisase.js';
import { chooseMove, weighCards } from '../ai/saizecisase.js';
import { SLIPS, again, cardsOf, hans, slipWith } from './common.js';

export default {
  Rules, chooseMove, enough: 0.5,
  choices(state) {
    const { swapped, closed, tricks, trick } = state;
    // Rounds from before it was written down when that happened.
    if ([swapped, closed].some((one) => one && one.at === undefined)) return [];
    const out = [];
    let now = again(Rules, state);
    [...tricks, ...(trick.length ? [{ cards: trick }] : [])].forEach(({ cards }, at) => {
      if (swapped?.at === at) now = Rules.apply(now, { type: 'swap' });
      if (closed?.at === at) now = Rules.apply(now, { type: 'close' });
      cards.forEach(({ seat, card }) => {
        if (seat === 0) { const view = Rules.view(now, 0); out.push({ at, card, view, state: now, can: Rules.playable(view.hand, view.trick, view.trump, Rules.strict(view)) }); }
        now = Rules.apply(now, { type: 'card', card });
      });
    });
    return out;
  },
  // In points on the board.
  weigh: ({ view, can }, random) => ({ moves: cardsOf(can), worth: weighCards(view, hans, random, can) }),
  slips: SLIPS,
  slipOf: slipWith(Rules.winning),
};
