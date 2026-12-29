// pachet.js
// The pack, to be looked at outside any game: its order, and what each card is
// worth where. Nothing here knows about the screen.

import { DECK_32, POINTS, SUITS, rankOf } from './deck.js';
import { WORTH } from './games/minti.js';
import { worth as atSeptic } from './games/septic.js';
import { valueOf } from './games/douazecisiunu.js';
import { DECK } from './games/popa.js';
import { shuffle } from './random.js';

// As they're laid out: a suit in each row, and Popa at the end.
export const IN_ORDER = [...DECK_32, 'popa'];
export const shuffled = (order, random) => shuffle(order, random);
/** What was above goes under. */
export const cutAt = (order, n) => [...order.slice(n), ...order.slice(0, n)];
export const SCENES = ['atelier', 'teatru', 'negustor', 'jucatori'];
export { SUITS };

/** What a card is good for: { points: null if it isn't used, septic, cuts, twentyOne, claim, popa } */
export function usesOf(card) {
  if (card === 'popa') return null;
  const rank = rankOf(card);
  return { points: ['8', '7'].includes(rank) ? null : POINTS[rank], septic: atSeptic(card), twentyOne: valueOf(card), claim: WORTH[rank], popa: DECK.includes(card) };
}
