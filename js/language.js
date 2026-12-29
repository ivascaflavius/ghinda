// language.js
// Which language the game speaks. Decided once, as it starts: another one means
// starting again, since the words are held on to all over.

// Until everything is translated, English is only reached through dev mode.
export const OPEN = false;

const ROMANIAN_CLOCKS = ['Europe/Bucharest', 'Europe/Chisinau'];

/** What was chosen, or else a guess. Many in Romania keep their devices in
 * English, so Romanian anywhere among the languages is enough, and so is the
 * clock. clock: a time zone. */
export function chooseLanguage({ chosen, languages = [], clock = '', open = OPEN }) {
  if (['ro', 'en'].includes(chosen)) return chosen;
  if (!open) return 'ro';
  return languages.some((one) => /^ro\b/i.test(one)) || ROMANIAN_CLOCKS.includes(clock) ? 'ro' : 'en';
}

export const guessed = (chosen) => chooseLanguage({
  chosen,
  languages: globalThis.navigator?.languages ?? [],
  clock: Intl.DateTimeFormat().resolvedOptions().timeZone,
});
