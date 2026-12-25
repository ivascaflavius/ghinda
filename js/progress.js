// progress.js
// What's been won: places on the map, their card backs and tables, the best
// results, the wedding, and all of it in a file.

import { getSettings, load, save } from './settings.js';
import { IDS } from './ai/characters.js';

export const NEEDED = 3; // wins with somebody at the table

export const winsWith = (id) => load('wins.v1')?.[id] ?? 0;
// Returns whether this was the win that earned the place.
export function addWin(id) {
  const n = winsWith(id) + 1;
  save('wins.v1', { ...load('wins.v1'), [id]: n });
  return n === NEEDED;
}
export const hasPlace = (id) => winsWith(id) >= NEEDED;
// Everybody starts with the back of the place they're from.
export const hasBack = (id) => hasPlace(id) || home() === id;
function home() { const { from } = getSettings(); return IDS.includes(from) ? from : 'florea'; }
export function currentBack() {
  const { back } = getSettings();
  return IDS.includes(back) && hasBack(back) ? back : home();
}
export function currentPlace() {
  const { place } = getSettings();
  return IDS.includes(place) && hasPlace(place) ? place : null;
}
export const placesLeft = () => IDS.filter((id) => !hasPlace(id)).length;

// The best of each: { streak, now, bid, lies, wedding }
export const getBest = () => load('best.v1') ?? {};
export function noteBest(name, value) {
  const best = getBest();
  if (value > (best[name] ?? 0)) save('best.v1', { ...best, [name]: value });
}
export function noteResult(won) {
  const now = won ? (getBest().now ?? 0) + 1 : 0;
  save('best.v1', { ...getBest(), now });
  noteBest('streak', now);
}

// The wedding: which game is on, and how many were won.
export const getWedding = () => load('wedding.v1');
export const setWedding = (value) => save('wedding.v1', value);

const NAMES = ['settings.v1', 'records.v1', 'wins.v1', 'best.v1', 'wedding.v1'];
export const packUp = () => JSON.stringify({ app: 'ghinda', version: 1, data: Object.fromEntries(NAMES.map((name) => [name, load(name)])) });
// Null if it isn't a file of ours.
export function unpack(text) {
  let file = null;
  try { file = JSON.parse(text); } catch (err) { return null; }
  if (file?.app !== 'ghinda' || !file.data || typeof file.data !== 'object') return null;
  const data = NAMES.map((name) => [name, file.data[name] ?? null]);
  return data.every(([, value]) => value === null || (typeof value === 'object' && !Array.isArray(value))) ? data : null;
}
export const restore = (data) => data.forEach(([name, value]) => save(name, value));
