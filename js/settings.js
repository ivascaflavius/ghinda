// settings.js
// Everything saved in the browser goes through here, under one prefix: other
// apps share this github.io address and its storage.

const PREFIX = 'ghinda.';
const DEFAULTS = {
  sound: 80, music: 35, around: 50, muted: false,
  haptics: null, // null: on, unless the device asks for less motion
  speed: 'normal', ritual: true, old: true, chatter: 'molcom', tongue: 'vorba',
  signs: null, // null: off, and asked about once where the cards are small
  taps: null,
  throws: false, // cards can be thrown with a finger
  sorts: true, // the hand puts itself in order
  deals: false, // the player deals packet by packet when it's their turn to
  learns: true, // some of the others take note of how the player bids
  chibit: true, // somebody looking on can be asked
  rules: 'difera', // when the rules are told as a game begins: difera | mereu | deloc
  hosts: false, // the house rules of whoever is asked to the table
  points: null, // of the round: null is decided by the level
  hints: true, seen: [],
  letters: 'normale', // how large the words are: normale, mari or foarte
  kept: 0, // games finished when everything was last saved in a file, or that was last offered
  language: null, // ro or en; null: js/language.js decides
  news: null, // the version whose news were read
  full: false, // over the whole screen, where that can be chosen
  light: 'zi', lit: 'zi', // js/lamp.js: now, and before the lamp was put out
  from: null, // whose place the player is from, or 'other'
  pack: 'ardelenesti', // or franceze, see js/franceze.js
  cards: 'purtate', // how old they look
  back: null, place: null, // what the cards and the table look like, once won
  partner: 'florea', level: 'mediu', last: 'cruce',
  options: {}, // of Cruce, from before there were other games
  games: {}, // options, by game
};

export function load(name) {
  try { return JSON.parse(localStorage.getItem(PREFIX + name)); } catch (err) { return null; } // blocked, or damaged
}
export function save(name, value) {
  try {
    if (value === null) localStorage.removeItem(PREFIX + name);
    else localStorage.setItem(PREFIX + name, JSON.stringify(value));
  } catch (err) { /* full or blocked: it still works, it just isn't saved */ }
}

const kindOf = (value) => (value === null ? 'null' : Array.isArray(value) ? 'list' : typeof value);
/** What was saved, on top of what it's like when there's nothing yet. A file may
 *  have been changed by hand, so what's of another kind is left out. Where
 *  there's nothing at first, any plain value will do. */
export const fit = (saved, like) => ({ ...like, ...Object.fromEntries(Object.entries(kindOf(saved) === 'object' ? saved : {}).filter(([name, value]) => !Object.hasOwn(like, name)
  || kindOf(value) === kindOf(like[name]) || (like[name] === null && kindOf(value) !== 'list' && kindOf(value) !== 'object'))) });

/** All that's saved, or something new each time if it can't be read. */
export function everything() {
  try { return Object.entries(localStorage).filter(([name]) => name.startsWith(PREFIX)).sort(); } catch (err) { return Math.random(); }
}

/** Nothing is left of what was saved, as on the first visit. Only the language stays. */
export function wipe() {
  const { language } = settings;
  try { Object.keys(localStorage).filter((name) => name.startsWith(PREFIX)).forEach((name) => localStorage.removeItem(name)); } catch (err) { return; }
  if (language) save('settings.v1', { v: settings.v, language });
}

const saved = load('settings.v1');
let settings = fit(saved, DEFAULTS);
// Until version 1 the music started switched off, so a zero from then was
// nobody's choice.
if (saved && !saved.v) settings.music = saved.music || DEFAULTS.music;
// Until 1.8 the old letters started switched off, and that was saved as well.
if (saved && !(saved.v >= 2)) settings.old = true;
// Until 1.17 the points of the round were shown on every level, and that was saved as well.
if (saved && !(saved.v >= 3) && saved.points) settings.points = null;
// In 1.30 the lamp was only on or off.
if (saved?.lamp && !saved.light) settings.light = settings.lit = 'aprinsa';
delete settings.lamp;
// Until 3.12 the room had no loudness of its own, but went with the music.
if (saved && !(saved.v >= 4) && settings.music !== DEFAULTS.music) settings.around = settings.music;
settings.v = 4;
export const getSettings = () => settings;
export function saveSettings(change) {
  settings = { ...settings, ...change };
  save('settings.v1', settings);
}

const SPEED = { tihnit: 1.6, normal: 1, iute: 0.5 };
export const pace = (ms) => ms * SPEED[settings.speed];

// At a real table nobody counts aloud, so on the hardest level neither do we.
export const showsPoints = (level) => settings.points ?? level !== 'greu';

// Games won and played, by level.
export function getRecord(game, level) {
  const [won, played] = load('records.v1')?.[game]?.[level] ?? [0, 0];
  return { won, played };
}
export const gamesPlayed = () => Object.values(load('records.v1') ?? {}).reduce((sum, levels) => sum + Object.values(levels).reduce((n, [, played]) => n + played, 0), 0);
export function addRecord(game, level, victory) {
  const all = load('records.v1') ?? {};
  const { won, played } = getRecord(game, level);
  save('records.v1', { ...all, [game]: { ...all[game], [level]: [won + (victory ? 1 : 0), played + 1] } });
}

// The house rules somebody last used for a game.
export const getOptions = (game) => settings.games[game] ?? (game === 'cruce' ? settings.options : {});
export const saveOptions = (game, change) => saveSettings({ games: { ...settings.games, [game]: { ...getOptions(game), ...change } } });
