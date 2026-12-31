// raboj.js
// The tally stick: a notch for each thing worth telling. What earns one is
// decided here, from a finished game or from something that just happened. Each
// can be cut on a phone, a tablet and a computer: nothing asks for what only
// some screens have room for.

import { load, save, getRecord } from './settings.js';
import { IDS, LEVELS } from './ai/characters.js';
import { isFire, total } from './games/douazecisiunu.js';
import { teamOf } from './games/cruce.js';
import { rankOf } from './deck.js';

// In the order they're listed. The hidden ones only say so until they're cut.
export const NOTCHES = ['prima', 'toate', 'greu', 'serie', 'curat', 'licitatie', 'patruzeci', 'zero', 'maini', 'opt', 'inchis', 'sase', 'foc', 'douazeci', 'asul', 'prinsi', 'popa', 'nunta', 'zi', 'zile', 'vorbe', 'talmaci', 'tinuturi', 'poveste', 'oaspeti', 'sarbatori', 'sticla', 'cana', 'pisica', 'lampa', 'furt', 'urs', 'boabe'];
export const HIDDEN = ['furt', 'urs', 'boabe'];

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
  const over = !!state.summary && state.phase === 'summary';
  return Object.entries({
    maini: game === 'cruce' && over && state.tricks.length > 0 && state.tricks.every(({ winner }) => teamOf(winner, state.hands.length) === 0),
    opt: game === 'septic' && over && state.points[0] === 8,
    inchis: game === 'saizecisase' && over && state.closed?.seat === 0 && state.summary.change[0] > 0,
    sase: game === 'american' && state.owed >= 6 && state.pile.at(-1)?.seat === 0 && rankOf(state.pile.at(-1).card) === '2',
    douazeci: game === 'douazecisiunu' && over && state.hands[0].length >= 4 && total(state.hands[0]) === 21,
    prinsi: game === 'minti' && over && state.log.filter((e) => e.by === 0 && e.lied).length >= 4,
    licitatie: game === 'cruce' && !!state.summary && state.bidder === 0 && state.bid >= 4 && state.summary.kept,
    patruzeci: ['cruce', 'saizecisase'].includes(game) && state.calls.some((c) => c.seat === 0 && c.points === 40),
    foc: game === 'douazecisiunu' && isFire(state.hands?.[0] ?? []),
  }).filter(([, yes]) => yes).map(([id]) => id);
}
/** Won against people whose own language was never explained. */
export const understood = ({ won, alone, chatter, foreign }) => !!(won && alone && foreign && chatter !== 'tace');
/** A whole game in which Hans found nothing wrong: rounds as he keeps them. */
export const spotless = (rounds) => rounds.length >= 3 && rounds.every(({ loss }) => !loss);
