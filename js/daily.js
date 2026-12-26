// daily.js
// One game a day, the same for everybody: the same game, people and cards.
// Pure: today's date comes in from outside.

import { createRandom, shuffle } from './random.js';
import { IDS } from './ai/characters.js';

// Popa prostu' goes by reflexes, so it can't be the same for two people.
export const GAMES = ['cruce', 'septic', 'cruce', 'saizecisase', 'american', 'cruce', 'douazecisiunu', 'minti'];

const pad = (n) => String(n).padStart(2, '0');
/** "2026-12-24", by the clock on the device. */
export const dayOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const noon = (day) => Date.parse(`${day}T12:00:00Z`);
export const dayBefore = (day) => new Date(noon(day) - 864e5).toISOString().slice(0, 10);
export const isDay = (text) => /^20\d\d-\d\d-\d\d$/.test(text) && !Number.isNaN(noon(text)) && new Date(noon(text)).toISOString().startsWith(text);

/** What's played on a day. Changing any of this changes today's game for some. */
export function gameOf(day) {
  let seed = 2166136261;
  for (const c of `ghinda ${day}`) seed = Math.imul(seed ^ c.codePointAt(0), 16777619) >>> 0;
  const [guest, ...others] = shuffle(IDS, createRandom(seed));
  return { game: GAMES[Math.round(noon(day) / 864e5) % GAMES.length], guest, others, seed, level: 'mediu' };
}

export const NO_DAYS = { last: '', streak: 0 };
/** Days in a row, still alive if today's or yesterday's was finished. */
export const streakOn = (days, today) => (days.last && (days.last === today || days.last === dayBefore(today)) ? days.streak : 0);
/** After finishing. A game begun before midnight still counts for its day; one from an older link never does. */
export function finishDay(days, day, today) {
  if (day === days.last || (day !== today && (day > today || day < days.last))) return days;
  return { ...days, last: day, streak: streakOn(days, day) + 1 };
}
