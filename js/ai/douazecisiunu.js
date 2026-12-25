// ai/douazecisiunu.js
// How the others play Twenty-one. They only receive view().

import { DECK_32 } from '../deck.js';
import { BETS, total, valueOf } from '../games/douazecisiunu.js';

export function chooseMove(view, profile, random) {
  const { seat, purse, hand, bank, shown } = view;
  if (view.phase === 'bet') {
    const bold = 1 + profile.curaj * 3.2 + (random() - 0.5) * 2.4;
    // Somebody who's behind near the end takes a chance.
    const late = view.dealNo + 1 >= view.options.players * view.options.target && purse[seat] < Math.max(...purse) ? 1.5 : 0;
    const most = Math.min(BETS.at(-1), purse[seat]);
    return { type: 'bet', value: Math.max(1, Math.min(most, Math.round(bold + late))) };
  }
  const mine = total(hand);
  if (random() < profile.slips) return { type: random() < 0.5 ? 'draw' : 'stop' };
  if (seat === bank) return { type: mine < 17 ? 'draw' : 'stop' };
  // How many of the cards that could come next are too many.
  const seen = new Set(shown.flat().filter(Boolean));
  const free = DECK_32.filter((card) => !seen.has(card));
  const bust = free.filter((card) => mine + valueOf(card) > 21).length / free.length;
  return { type: bust < 0.42 + profile.curaj * 0.14 ? 'draw' : 'stop' };
}
