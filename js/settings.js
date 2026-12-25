// settings.js
// Everything saved in the browser goes through here, under one prefix: other
// apps share this github.io address and its storage.

const PREFIX = 'ghinda.';
const DEFAULTS = {
  sound: 80, music: 0, muted: false,
  speed: 'normal', chatter: 'molcom',
  signs: null, // null: decided by the size of the screen
  taps: null,
  points: true, hints: true, seen: [],
  partner: 'florea', level: 'mediu', options: {},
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

const saved = load('settings.v1');
let settings = { ...DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
export const getSettings = () => settings;
export function saveSettings(change) {
  settings = { ...settings, ...change };
  save('settings.v1', settings);
}

// Games won and played, by level.
export function getRecord(game, level) {
  const [won, played] = load('records.v1')?.[game]?.[level] ?? [0, 0];
  return { won, played };
}
export function addRecord(game, level, victory) {
  const all = load('records.v1') ?? {};
  const { won, played } = getRecord(game, level);
  save('records.v1', { ...all, [game]: { ...all[game], [level]: [won + (victory ? 1 : 0), played + 1] } });
}
