// raboj.js
// The tally stick: a notch for each thing worth telling. What earns one is
// decided here, from a finished game or from something that just happened. Each
// can be cut on a phone, a tablet and a computer: nothing asks for what only
// some screens have room for.

import { load, save, getRecord } from './settings.js';
import { IDS, LEVELS } from './ai/characters.js';
import { KINDS } from './kinds.js';

// In the order they're listed. The hidden ones only say so until they're cut.
export const NOTCHES = ['prima', 'toate', 'greu', 'serie', 'curat', 'licitatie', 'patruzeci', 'zero', 'maini', 'opt', 'inchis', 'sase', 'foc', 'douazeci', 'asul', 'prinsi', 'popa', 'intoarcere', 'mustata', 'cuvant', 'cinstit', 'nunta', 'zi', 'zile', 'vorbe', 'talmaci', 'tinuturi', 'poveste', 'oaspeti', 'sarbatori', 'sticla', 'cana', 'pisica', 'lampa', 'lacatus', 'gazde', 'noapte', 'furt', 'urs', 'boabe'];
export const HIDDEN = ['noapte', 'furt', 'urs', 'boabe'];

// Until 2.4 there was one for a tune on the plates, which few screens show. It
// counts for the jug that took its place.
const all = () => { const saved = load('raboj.v1') ?? {}; return saved.done?.blide && !saved.done.cana ? { ...saved, done: { ...saved.done, cana: 1 } } : saved; };
export const has = (id) => !!all().done?.[id];
export const cut = () => NOTCHES.filter(has).length;
/** Cuts these, and returns the ones that weren't there yet. */
export function carve(...ids) {
  const fresh = ids.filter((id) => NOTCHES.includes(id) && !has(id));
  if (fresh.length) save('raboj.v1', { ...all(), done: { ...all().done, ...Object.fromEntries(fresh.map((id) => [id, 1])) } });
  return fresh;
}

// Whom the player has clinked glasses with. Until 2.4 it was whose food was
// eaten, and those still count.
export function toasted(ids) {
  const food = [...new Set([...(all().food ?? []), ...ids])];
  save('raboj.v1', { ...all(), food });
  return food.length >= IDS.length ? carve('oaspeti') : [];
}

// Which of the six regions were read about, to the end.
export function readAbout(id) {
  const lands = [...new Set([...(all().lands ?? []), id])];
  save('raboj.v1', { ...all(), lands });
  return lands.length >= IDS.length ? carve('tinuturi') : [];
}

const IN_A_ROW = 5; // bids kept, one after the other
/** After a round in which the player bid the most. */
export function keptWord(kept) {
  const row = kept ? (all().words ?? 0) + 1 : 0;
  save('raboj.v1', { ...all(), words: row });
  return row >= IN_A_ROW ? carve('cuvant') : [];
}

// Won by the rules of somebody's own house.
export function wonAt(id) {
  const homes = [...new Set([...(all().homes ?? []), id])];
  save('raboj.v1', { ...all(), homes });
  return homes.length >= IDS.length ? carve('gazde') : [];
}

export const OPENED = 20; // locks without help, for the one with the padlock
const names = (earned) => Object.entries(earned).filter(([, yes]) => yes).map(([id]) => id);
/** What a finished game was worth. best: the records after it. What only one
 *  game can bring is in its kind (notches and notchesNow in js/kinds/). */
export function earnedBy({ state, level, won, best, games, daily = 0, party = null, points = [], hour = 12 }) {
  const played = (id) => Object.keys(LEVELS).some((l) => getRecord(id, l).won);
  return names({
    prima: won,
    toate: games.every(played),
    greu: won && level === 'greu',
    serie: (best.streak ?? 0) >= 5,
    // By one point, where points are gathered.
    mustata: won && !!KINDS[state.game].close && state.score[0] - Math.max(...state.score.slice(1)) === 1,
    noapte: hour < 5,
    ...KINDS[state.game].notches?.(state, won, points),
    nunta: party >= 4,
    zi: daily >= 1,
    zile: daily >= 3,
  });
}
/** What a round, or one move in it, was worth. */
export const earnedNow = (state) => names(KINDS[state.game].notchesNow?.(state, !!state.summary && state.phase === 'summary') ?? {});
/** Won against people whose own language was never explained. */
export const understood = ({ won, alone, chatter, foreign }) => !!(won && alone && foreign && chatter !== 'tace');
/** A whole game in which Hans found nothing wrong: rounds as he keeps them. */
export const spotless = (rounds) => rounds.length >= 3 && rounds.every(({ loss }) => !loss);
