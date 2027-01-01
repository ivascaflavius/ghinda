// challenge.js
// "Provocarea gazdei": one thing to do each week, the same for everybody, with
// one of the six at the table. Nothing is lost by leaving it. Pure: the week
// comes in from outside.

import { IDS } from './ai/characters.js';

const others = ({ score }) => Math.max(...score.slice(1));
// In which game, and what has to come of it.
const DARES = [
  ['cruce', 'cruce', ({ won }) => won],
  ['curat', 'septic', ({ won, state }) => won && others(state) === 0],
  ['prinse', 'minti', ({ state }) => state.log.filter((e) => e.by === 0 && e.lied).length >= 3],
  ['departe', 'saizecisase', ({ won, state }) => won && state.score[0] - others(state) >= 3],
  ['american', 'american', ({ won }) => won],
  ['greu', 'cruce', ({ won, level }) => won && level === 'greu'],
  ['boabe', 'douazecisiunu', ({ won, state }) => won && state.score[0] >= 30],
  ['litere', 'popa', ({ won, state }) => won && state.score[0] <= 2],
];
export const KINDS_OF = DARES.map(([id]) => id);

/** week: its Monday, as weekOf() gives it. Changing any of this changes it for
 *  some halfway. */
export function dareOf(week) {
  const n = Math.round(Date.parse(`${week}T12:00:00Z`) / (7 * 864e5));
  const [id, game] = DARES[n % DARES.length];
  return { week, id, game, host: IDS[(n + 3 * Math.floor(n / DARES.length)) % IDS.length] };
}
/** Whether a finished game was it. */
export const isMet = ({ id, game, host }, played) => played.state.game === game && played.people.includes(host) && !!DARES.find(([one]) => one === id)[2](played);
