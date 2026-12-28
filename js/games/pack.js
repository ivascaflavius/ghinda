// pack.js
// The pack before it's dealt, shuffled or only gathered up. Somebody cuts it,
// or knocks on it to leave it as it is, and that decides the cards.
//   state.cut: null until then, 0 for a knock, else how many cards went under
//   state.heap: with the house rule 'gathered', the last round as it lay

import { createRandom, mixSeed, shuffle } from '../random.js';

export function pack(deck, state) {
  const { seed, dealNo, cut, heap, options } = state;
  const random = createRandom(mixSeed(seed, dealNo));
  const cards = options?.gathered && heap?.length === deck.length ? squared(heap, random) : shuffle(deck, random);
  return [...cards.slice(cut || 0), ...cards.slice(0, cut || 0)];
}

/** Everybody's tricks, one side's on the other's, and whatever wasn't played. */
export function gather(deck, { tricks, hands, stock, trick }, teamOf) {
  const sides = [...new Set(tricks.map(({ winner }) => teamOf(winner)))].sort();
  const heap = [...sides.flatMap((side) => tricks.filter(({ winner }) => teamOf(winner) === side).flatMap(({ cards }) => cards.map((p) => p.card))),
    ...(trick ?? []).map((p) => p.card), ...hands.flat(), ...(stock ?? [])];
  return [...heap, ...deck.filter((card) => !heap.includes(card))];
}

// Not shuffled: a few packets change places, as when it's knocked together.
function squared(heap, random) {
  let cards = heap;
  for (let i = 0; i < 3; i++) {
    const from = 1 + Math.floor(random() * (cards.length - 6));
    const size = 3 + Math.floor(random() * 6);
    cards = [...cards.slice(from, from + size), ...cards.slice(0, from), ...cards.slice(from + size)];
  }
  return cards;
}
