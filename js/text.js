// text.js
// All wording. Nothing else holds words people see, so another language is one
// more file with the same shape.

import { guessed } from './language.js';
import { getSettings } from './settings.js';
import { en } from './text/en.js';
import { ro } from './text/ro.js';

// Names of games and people are the same in both, and are only written once.
// tests/english.test.js knows which those are.
const filled = (whole, part) => {
  if (part === undefined) return whole;
  if (!whole || typeof whole !== 'object' || Array.isArray(whole)) return part;
  return Object.fromEntries([...new Set([...Object.keys(whole), ...Object.keys(part)])].map((key) => [key, key in whole ? filled(whole[key], part[key]) : part[key]]));
};

export const TEXTS = { ro, en: filled(ro, en) };
export const language = guessed(getSettings().language);
export const T = TEXTS[language];
