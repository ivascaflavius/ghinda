// deck.js
// The 32 cards. A card is written 'suit-rank', such as 'ghinda-as'.

export const SUITS = ['ghinda', 'verde', 'rosu', 'duba'];
// From the strongest to the weakest, as in Cruce and 66.
export const RANKS = ['as', '10', '4', '3', '2', '9', '8', '7'];
export const POINTS = { as: 11, 10: 10, 4: 4, 3: 3, 2: 2, 9: 0, 8: 0, 7: 0 };

export const cardOf = (suit, rank) => `${suit}-${rank}`;
export const suitOf = (card) => card.slice(0, card.indexOf('-'));
export const rankOf = (card) => card.slice(card.indexOf('-') + 1);
export const pointsOf = (card) => POINTS[rankOf(card)];
export const strengthOf = (card) => RANKS.length - RANKS.indexOf(rankOf(card));

export const deckOf = (ranks) => SUITS.flatMap((suit) => ranks.map((rank) => cardOf(suit, rank)));
export const DECK_24 = deckOf(RANKS.slice(0, 6));
export const DECK_32 = deckOf(RANKS);

// In the hand: suits together, strongest first, and the trumps before the rest.
export const sortCards = (cards, trump) => [...cards].sort((a, b) => (suitOf(b) === trump) - (suitOf(a) === trump) || SUITS.indexOf(suitOf(a)) - SUITS.indexOf(suitOf(b)) || strengthOf(b) - strengthOf(a));
