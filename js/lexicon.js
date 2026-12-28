// lexicon.js
// The words of the place: what they mean, and which of them have been heard at
// the table, from whom.

import { T } from './text.js';
import { load, save } from './settings.js';

export const MANY = 20; // heard, for a notch on the tally stick

// Every form that comes up in a line, with its meaning there and the entry it belongs to.
const forms = new Map(T.words.people.flatMap(({ word, means, forms: more = {} }) => [[word, means], ...Object.entries(more)].map(([form, meaning]) => [form, { word, meaning }])));

const wordsIn = (text) => [...new Set(text.toLowerCase().match(/[a-záéüăâîșț]+/g) ?? [])].filter((form) => forms.has(form));
/** The words worth explaining in a line, with what they mean. */
export const rareWords = (text) => wordsIn(text).map((form) => [form, forms.get(form).meaning]);

/** Who says a word at all, the first of them with a line of theirs. */
export const saidBy = (word) => Object.entries(T.people).flatMap(([id, { lines }]) => {
  const line = Object.values(lines).flat().find((text) => wordsIn(text).some((form) => forms.get(form).word === word));
  return line ? [[id, line]] : [];
});

const entriesIn = (text) => [...new Set(wordsIn(text).map((form) => forms.get(form).word))];
/** word: [who, the line]. Found again from the lines that were kept, so a word
 *  always comes with a line it's in, also when the entries have changed since. */
export function heard() {
  const all = {};
  for (const [id, text] of Object.values(load('vorbe.v1') ?? {})) for (const word of entriesIn(text)) all[word] ??= [id, text];
  return all;
}
/** Somebody said a line. Returns how many of the words in it are new. */
export function hear(id, text) {
  const all = heard();
  const fresh = entriesIn(text).filter((word) => !Object.hasOwn(all, word));
  if (fresh.length) save('vorbe.v1', { ...all, ...Object.fromEntries(fresh.map((word) => [word, [id, text]])) });
  return fresh.length;
}
export const countHeard = () => T.words.people.filter(({ word }) => Object.hasOwn(heard(), word)).length;
