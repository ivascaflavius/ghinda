// sent.js
// A given game in a few letters, so that somebody else can play it with the
// same people, rules and cards. The pack is shuffled from the seed, and what
// was done to it before each round is told round by round.
// A rule is told by its place in OPTIONS, and so is its value. A new rule goes at
// the end there, with how it was played until then as its first value: a link from
// before has nothing about it, and still opens.

import { KINDS } from './kinds.js';
import { IDS, LEVELS } from './ai/characters.js';

const LEVEL_IDS = Object.keys(LEVELS);
export const DEALT_AGAIN = 'again'; // Florea turned a card over, so the round was dealt once more

/** game: { id, level, seed, people: [null, ...ids], options, cuts } */
export function encode({ id, level, seed, people, options, cuts = [] }) {
  const { OPTIONS } = KINDS[id].Rules;
  const rules = Object.entries(OPTIONS).map(([name, values]) => Math.max(0, values.indexOf(options[name]))).join('');
  const done = cuts.slice(0, 200).map((cut) => (cut === DEALT_AGAIN ? '_' : (cut ?? 0).toString(36))).join('');
  return [id, LEVEL_IDS.indexOf(level), (seed >>> 0).toString(36), people.slice(1).map((who) => IDS.indexOf(who)).join(''), rules, done].join('.');
}

/** What encode() was given, or null if it's anything else. */
export function decode(text) {
  const [id, level, seed, people, rules, cuts = '', ...more] = String(text).split('.');
  if (more.length || !Object.hasOwn(KINDS, id) || !/^[0-2]$/.test(level) || !/^[0-9a-z]{1,7}$/.test(seed) || !/^[0-5]{1,3}$/.test(people) || !/^\d+$/.test(rules) || !/^[0-9a-z_]{0,200}$/.test(cuts)) return null;
  const { seats, Rules } = KINDS[id];
  const names = Object.keys(Rules.OPTIONS);
  if (rules.length > names.length || names.some((name, i) => Rules.OPTIONS[name][rules[i] ?? 0] === undefined)) return null;
  const options = { ...Rules.DEFAULTS, ...Object.fromEntries(names.map((name, i) => [name, Rules.OPTIONS[name][rules[i] ?? 0]])) };
  const ids = [...people].map((n) => IDS[n]);
  const number = parseInt(seed, 36);
  if (number >= 2 ** 32 || ids.length + 1 !== seats(options) || new Set(ids).size !== ids.length) return null;
  return { id, level: LEVEL_IDS[level], seed: number, people: [null, ...ids], options, cuts: [...cuts].map((c) => (c === '_' ? DEALT_AGAIN : parseInt(c, 36))) };
}
