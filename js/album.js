// album.js
// Rounds somebody wanted to keep, to be seen again trick by trick. Only what's
// needed for that is stored, on the device and in the file with everything else.

import { load, save } from './settings.js';
import { IDS } from './ai/characters.js';

const NAME = 'album.v1';
export const MOST = 20;
export const KEEPS = ['cruce', 'septic', 'saizecisase']; // the games of tricks
export const keyOf = ({ game, seed, dealNo }) => `${game}.${seed}.${dealNo}`;

// A file may have been changed by hand.
const list = (x) => Array.isArray(x);
const whole = (one) => one && KEEPS.includes(one.game) && typeof one.day === 'string' && list(one.people) && one.people.slice(1).every((id) => IDS.includes(id)) && list(one.points) && list(one.change)
  && one.change.length === one.points.length && list(one.tricks) && one.tricks.length > 0
  && [...one.tricks, { cards: one.trick }].every(({ cards }) => list(cards) && cards.every((p) => typeof p?.card === 'string' && p.seat >= 0 && p.seat < one.people.length));
/** The newest first. */
export const kept = () => { const rounds = load(NAME)?.rounds; return list(rounds) ? rounds.filter(whole).slice(0, MOST) : []; };
export const inAlbum = (key) => kept().some((one) => one.key === key);
export const isFull = () => kept().length >= MOST;
/** A finished round. Returns whether there was room for it. */
export function keep(state, people, day) {
  const key = keyOf(state);
  if (inAlbum(key)) return true;
  if (isFull()) return false;
  const { game, tricks, trick, calls = [], points, trump = null, closed = null, hands, bidder = null, bid = null, summary } = state;
  save(NAME, { rounds: [{ key, day, game, people, tricks, trick, calls, points, trump, closed, hands, bidder, bid, change: summary.change }, ...kept()] });
  return true;
}
export const takeOut = (key) => save(NAME, { rounds: kept().filter((one) => one.key !== key) });
