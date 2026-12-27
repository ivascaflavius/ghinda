// lesson.js
// The first round of Cruce, with badea Vasile across the table. Everything in
// it is settled beforehand: the cards, what everybody gives, and what he says
// before each choice of the player's (T.lesson.tips, in the same order).

import * as Rules from './games/cruce.js';

export const PEOPLE = [null, 'florea', 'vasile', 'ileana'];
const bids = [2, 0, 0, 0];
const cards = `
  verde-as duba-2 verde-10 verde-9
  verde-3 rosu-9 ghinda-3 verde-2
  duba-4 duba-9 duba-as rosu-2
  duba-3 ghinda-9 duba-10 rosu-4
  ghinda-4 ghinda-as rosu-3 ghinda-10
  ghinda-2 rosu-10 rosu-as verde-4`.trim().split(/\s+/);
export const MOVES = [...bids.map((value) => ({ type: 'bid', value })), ...cards.map((card) => ({ type: 'card', card }))];

export const begin = () => Rules.cut(Rules.create({}, 1787), 0);
/** How many moves have been made. */
export const at = ({ bids: said, tricks, trick }) => said.filter((b) => b !== null).length + tricks.length * 4 + trick.length;
/** Which of the player's own choices comes next, counted from 0. */
export const step = (state) => (state.phase === 'bid' ? 0 : 1 + state.tricks.length);
