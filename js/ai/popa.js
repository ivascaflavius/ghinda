// ai/popa.js
// Which card the others hand on, and how fast they knock. They only receive
// view().

import { rankOf } from '../deck.js';
import { POPA } from '../games/popa.js';

// The card that helps least: Popa first, then whatever there's fewest of.
// Somebody too stubborn never finishes: two people after the same cards would
// wait for each other for ever, so there's always some change of mind.
export function leastUseful(hand, random = () => 0, doubt = 0) {
  const alike = (card) => (card === POPA ? 0 : hand.filter((c) => c !== POPA && rankOf(c) === rankOf(card)).length);
  return hand.map((card) => ({ card, worth: alike(card) + random() * doubt })).reduce((a, b) => (b.worth < a.worth ? b : a)).card;
}

const DOUBT = { usor: 2.8, mediu: 2.2, greu: 1.9 };
export const chooseMove = (view, profile, random) => ({ type: 'card', card: leastUseful(view.hand, random, DOUBT[profile.level]) });

// Milliseconds until they knock.
export const reaction = (profile, random) => (profile.react + random() * 420) * { usor: 1.45, mediu: 1.12, greu: 0.85 }[profile.level];
