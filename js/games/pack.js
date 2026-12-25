// pack.js
// The shuffled pack before it's dealt. Somebody cuts it, or knocks on it to
// leave it as it is, and that decides the cards.
//   state.cut: null until then, 0 for a knock, else how many cards went under

import { createRandom, mixSeed, shuffle } from '../random.js';

export function pack(deck, { seed, dealNo, cut }) {
  const cards = shuffle(deck, createRandom(mixSeed(seed, dealNo)));
  return [...cards.slice(cut || 0), ...cards.slice(0, cut || 0)];
}
