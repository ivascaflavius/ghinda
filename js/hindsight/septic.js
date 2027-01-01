// hindsight/septic.js
// Șeptic, as Hans goes over it again.

import * as Rules from '../games/septic.js';
import { chances, chooseMove } from '../ai/septic.js';
import { rankOf } from '../deck.js';
import { again, hans } from './common.js';

function slipOf({ card, instead, view: { trick, options: { players } } }) {
  if (!card) return 'lasa';
  if (!instead) return 'tine';
  if (!trick.length) return 'incepi';
  const [did, better] = [card, instead].map((c) => ({ cuts: Rules.cuts(c, trick, players), seven: rankOf(c) === '7', worth: Rules.worth(c) }));
  if (did.cuts !== better.cuts) return did.cuts ? 'tai' : 'nu_tai';
  if (did.seven && !better.seven) return 'septar';
  return did.worth > better.worth ? 'dai' : did.worth < better.worth ? 'pastrezi' : 'alta';
}

export default {
  Rules, chooseMove, enough: 0.18,
  choices(state) {
    const out = [];
    let now = again(Rules, state);
    state.tricks.forEach(({ cards }, at) => {
      const note = (card) => { if (now.turn === 0) out.push({ at, card, view: Rules.view(now, 0), state: now }); };
      cards.forEach(({ card }) => { note(card); now = Rules.apply(now, { type: 'card', card }); });
      if (now.trick.length) { note(null); now = Rules.apply(now, { type: 'stop' }); }
    });
    return out;
  },
  // In chances to take the round.
  weigh: ({ view }, random) => chances(view, hans, random),
  // Only the rank counts.
  same: (a, b) => rankOf(a) === rankOf(b),
  // A round is taken or not, and may be nobody's.
  brought: (change, mine) => { const own = change[mine] ? 1 : change.some(Boolean) ? 0 : 0.5; return { own, all: own }; },
  slips: ['incepi', 'lasa', 'tine', 'tai', 'nu_tai', 'septar', 'dai', 'pastrezi', 'alta'],
  slipOf,
};
