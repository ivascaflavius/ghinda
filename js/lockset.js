// lockset.js
// The locks game by game. What's saved goes by the place of each in the whole
// list, while people see them numbered from one in each game.

import { LOCKS } from './data/locks.js';

export const gameOf = (at) => LOCKS[at].game ?? 'cruce';
export const LOCK_GAMES = [...new Set(LOCKS.map((_, at) => gameOf(at)))];
/** Their places in the list. */
export const placesOf = (game) => LOCKS.map((_, at) => at).filter((at) => gameOf(at) === game);
export const numberOf = (at) => at - placesOf(gameOf(at))[0] + 1;
/** Which one to begin with: where the player was, or the first that's still shut. */
export const beginAt = (game, { done, at }) => (LOCKS[at] && gameOf(at) === game ? at : placesOf(game).find((one) => !done.includes(one)) ?? placesOf(game)[0]);
