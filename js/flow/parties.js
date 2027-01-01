// flow/parties.js
// The fair and the evening: a row of short games, each with a score of its own.

import { T } from '../text.js';
import { getSettings } from '../settings.js';
import { IDS } from '../ai/characters.js';
import * as Progress from '../progress.js';
import { programOf } from '../audio.js';
import { GAMES, gamesOf, weekOf } from '../evening.js';
import { rulesAt } from '../hosts.js';
import { app } from '../app.js';
import { atEvening, atFair, mixed, ORDER, today } from './saved.js';

export function fairNow() {
  const party = Progress.getFair();
  if (party && party.at < ORDER.length) return party;
  const guests = mixed(IDS);
  const again = guests.slice(0, -1).reduce((a, b) => (Progress.winsWith(b) > Progress.winsWith(a) ? b : a));
  return { at: 0, won: 0, guests: [...guests, again], took: [] };
}
// Four stalls lost, and the golden acorn is out of reach: there may be another fair.
export const beyond = (party) => party.at < ORDER.length && party.at - party.won > ORDER.length - PRIZE;
export const hostAt = (party, i) => party.guests[i % party.guests.length];
// By the host's rules, only shorter.
export const atStall = (kind, host) => ({ ...kind.Rules.DEFAULTS, ...rulesAt(host, kind.id), ...kind.short });
export function eveningNow() {
  const saved = Progress.getEvening();
  if (saved?.week && saved.at > 0 && saved.at < GAMES) return saved;
  const week = weekOf(today());
  return saved?.week === week && saved.at < GAMES ? saved : { week, at: 0, won: 0, first: saved?.first ?? null };
}
// The golden acorn, for four stalls out of seven. With a ribbon, for all.
export const PRIZE = 4;
export const trophy = (won) => `images/targ/ghinda-aur${won >= ORDER.length ? '-panglica' : ''}.webp`;
// Both are a row of games with a score of their own, on the same screens.
export const PARTIES = {
  targ: { words: T.fair, order: () => ORDER, now: () => (app.fair ??= fairNow()), get: Progress.getFair, set: (value) => { Progress.setFair(value); app.fair = null; }, best: () => Progress.getBest().wedding },
  sezatoare: { words: T.evening, order: () => gamesOf(eveningNow().week).map((one) => one.game), now: eveningNow, get: Progress.getEvening, set: Progress.setEvening,
    best: () => { const first = Progress.getEvening()?.first; return first?.week === weekOf(today()) ? first.won : null; } },
};
export const partyNow = () => (atFair() ? 'targ' : atEvening() ? 'sezatoare' : null);

// Whoever was chosen plays first, then the others by turns.
// In the room with the chest there's only the stove, and what's outside.
export const tuneNow = () => (app.screen === 'chest' ? [] : app.screen !== 'play' ? null : programOf(atFair() ? { hosts: PARTIES.targ.now().guests, at: PARTIES.targ.now().at } : { guest: app.game.guest, people: app.game.people, from: getSettings().from }));
