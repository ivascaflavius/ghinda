// hindsight/common.js
// What Hans needs at every game he goes over again.

import { profile } from '../ai/characters.js';
import { pointsOf } from '../deck.js';

export const hans = profile('hans', 'greu');
/** This round once more, from before anything was played in it. */
export const again = (Rules, state) => Rules.cut({ ...state, winner: null, score: state.score.map((s, i) => s - state.summary.change[i]) }, state.cut);
export const cardsOf = (can) => can.map((card) => ({ type: 'card', card }));

// Where a round goes by the points in the tricks, at Cruce and 66.
export const SLIPS = ['incepi', 'nu_iei', 'iei', 'greu', 'mic'];
export const slipWith = (winning) => ({ card, instead, view: { trick, trump } }) => {
  if (!trick.length) return 'incepi';
  const takes = (c) => winning([...trick, { seat: 0, card: c }], trump).seat === 0;
  if (takes(card) !== takes(instead)) return takes(card) ? 'iei' : 'nu_iei';
  return pointsOf(card) > pointsOf(instead) ? 'greu' : 'mic';
};
