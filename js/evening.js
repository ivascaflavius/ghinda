// evening.js
// Șezătoarea: three short games a week, with the same cards and people for
// everybody. Pure: the date comes in from outside.

import { createRandom, shuffle } from './random.js';
import { IDS } from './ai/characters.js';

export const GAMES = 3;
const OTHERS = ['septic', 'saizecisase', 'american', 'douazecisiunu', 'minti']; // Popa goes by reflexes

/** The Monday of a day's week, both as "2026-12-21". */
export function weekOf(day) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

/** What's played in a week. Changing any of this changes it for some halfway. */
export function gamesOf(week) {
  let seed = 2166136261;
  for (const c of `sezatoare ${week}`) seed = Math.imul(seed ^ c.codePointAt(0), 16777619) >>> 0;
  const random = createRandom(seed);
  const games = shuffle(['cruce', ...shuffle(OTHERS, random).slice(0, GAMES - 1)], random);
  const people = shuffle(IDS, random);
  return games.map((game, i) => {
    const guest = people[i];
    return { game, guest, others: people.filter((id) => id !== guest), seed: Math.floor(random() * 2 ** 32), level: 'mediu' };
  });
}
