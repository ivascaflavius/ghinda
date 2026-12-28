// raboj.js
// The tally stick: a notch for each thing worth telling. What earns one is
// decided here, from a finished game or from something that just happened.

import { load, save, getRecord } from './settings.js';
import { IDS, LEVELS } from './ai/characters.js';
import { isFire } from './games/douazecisiunu.js';

// In the order they're listed. The hidden ones only say so until they're cut.
export const NOTCHES = ['prima', 'toate', 'greu', 'serie', 'licitatie', 'patruzeci', 'zero', 'foc', 'asul', 'popa', 'nunta', 'zi', 'zile', 'oaspeti', 'sticla', 'blide', 'pisica', 'lampa', 'furt', 'urs', 'vorbe', 'boabe'];
export const HIDDEN = ['furt', 'urs', 'boabe'];

const all = () => load('raboj.v1') ?? {};
export const has = (id) => !!all().done?.[id];
export const cut = () => NOTCHES.filter(has).length;
/** Cuts these, and returns the ones that weren't there yet. */
export function carve(...ids) {
  const fresh = ids.filter((id) => NOTCHES.includes(id) && !has(id));
  if (fresh.length) save('raboj.v1', { ...all(), done: { ...all().done, ...Object.fromEntries(fresh.map((id) => [id, 1])) } });
  return fresh;
}

// Whose food was eaten up.
export function tasted(id) {
  const food = [...new Set([...(all().food ?? []), id])];
  save('raboj.v1', { ...all(), food });
  return food.length >= IDS.length ? carve('oaspeti') : [];
}

// Aces that were lies and that everybody believed. What was drawn is in the
// same order as what was said.
export const falseAces = ({ log, drawn }) => log.filter((e) => e.seat === 0)
  .filter((e, i) => e.rank === 'as' && e.by === null && !drawn[0][i].endsWith('-as')).length;

/** What a finished game was worth. best: the records after it. */
export function earnedBy({ state, level, won, best, games, daily = 0, party = null }) {
  const { game, score } = state;
  const played = (id) => Object.keys(LEVELS).some((l) => getRecord(id, l).won);
  return Object.entries({
    prima: won,
    toate: games.every(played),
    greu: won && level === 'greu',
    serie: (best.streak ?? 0) >= 5,
    zero: won && game === 'cruce' && Math.max(...score.slice(1)) <= 0,
    asul: game === 'minti' && falseAces(state) >= 3,
    popa: game === 'popa' && won && score[0] === 0,
    nunta: party >= 4,
    zi: daily >= 1,
    zile: daily >= 3,
  }).filter(([, yes]) => yes).map(([id]) => id);
}
/** What a round, or one move in it, was worth. */
export function earnedNow(state) {
  const { game } = state;
  return Object.entries({
    licitatie: game === 'cruce' && !!state.summary && state.bidder === 0 && state.bid >= 4 && state.summary.kept,
    patruzeci: ['cruce', 'saizecisase'].includes(game) && state.calls.some((c) => c.seat === 0 && c.points === 40),
    foc: game === 'douazecisiunu' && isFire(state.hands?.[0] ?? []),
  }).filter(([, yes]) => yes).map(([id]) => id);
}
