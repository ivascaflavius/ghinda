// hindsight/cruce.js
// Cruce, as Hans goes over it again.

import * as Rules from '../games/cruce.js';
import { chooseMove, weigh } from '../ai/cruce.js';
import { weighAlone } from '../ai/cruce-singur.js';
import { SLIPS, again, cardsOf, hans, slipWith } from './common.js';

export default {
  Rules, chooseMove, enough: 0.6,
  choices(state) {
    const { claimed, tricks, dealer, bids } = state;
    const players = state.hands.length;
    const out = [];
    let now = again(Rules, state);
    for (let i = 1; i <= players; i++) now = Rules.apply(now, { type: 'bid', value: bids[(dealer + i) % players] });
    if (now.picking) now = Rules.apply(now, state.snow === 'look' ? { type: 'look' } : { type: 'snow', value: now.hands[now.turn].indexOf(state.snow.card) - now.seen });
    // What's laid down all at once was nobody's choice any more.
    tricks.slice(0, tricks.length - (claimed?.cards.length ?? 0)).forEach(({ cards }, at) => cards.forEach(({ seat, card }) => {
      if (seat === 0) { const view = Rules.view(now, 0); out.push({ at, card, view, state: now, can: Rules.playable(view.hand, view.trick, view.trump, view.options.mustBeat, Rules.strict(view)) }); }
      now = Rules.apply(now, { type: 'card', card });
    }));
    return out;
  },
  // In points on the board.
  weigh: ({ view, can }, random) => ({ moves: cardsOf(can), worth: (view.counts.length === 4 ? weigh : weighAlone)(view, hans, random, can) }),
  slips: SLIPS,
  slipOf: slipWith(Rules.winning),
};
