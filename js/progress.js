// progress.js
// What's been won: places on the map, their card backs and tables, the best
// results, the fair, and all of it in a file.

import { fit, getSettings, load, save } from './settings.js';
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

// The best of each: { streak, now, bid, lies, wedding }, the last being
// the most stalls won at a fair, which used to be a wedding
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

// How it went the last time with somebody who played against you: { day, won,
// row }, row counting the same result in a row.
export const lastWith = (id) => load('meet.v1')?.[id] ?? null;
export function noteMeeting(id, won, day) {
  const before = lastWith(id);
  save('meet.v1', { ...load('meet.v1'), [id]: { day, won, row: before?.won === won ? before.row + 1 : 1 } });
}

// The game of the day: { last, streak, result: { day, won, text } }
export const getDays = () => { const days = load('daily.v1'); return typeof days?.last === 'string' ? days : null; };
export const setDays = (value) => save('daily.v1', value);

// The fair: { at, won, guests, took: [whether each stall so far was won] }
export const getFair = () => { const party = load('wedding.v1'); return party?.at >= 0 && Array.isArray(party.guests) && Array.isArray(party.took ?? []) ? party : null; };
export const setFair = (value) => save('wedding.v1', value);

// The evening of the week: { open, week, at, won, first: { week, won } }. It opens
// once there has been a fair.
export const getEvening = () => load('sezatoare.v1');
export const setEvening = (value) => save('sezatoare.v1', { ...value, open: true });
export const eveningOpen = () => !!getEvening()?.open || getBest().wedding > 0;

// The locks that were opened: { done: [numbers in the list], at }
export const getLocks = () => fit(load('incuietori.v1'), { done: [], at: 0 });
export const setLocks = (value) => save('incuietori.v1', value);

// The weeks in which the host's challenge was met.
export const getDares = () => fit(load('provocare.v1'), { done: [] }).done.filter((week) => typeof week === 'string');
export const noteDare = (week) => save('provocare.v1', { done: [...getDares().filter((one) => one !== week), week].slice(-200) });

const NAMES = ['settings.v1', 'records.v1', 'wins.v1', 'best.v1', 'wedding.v1', 'sezatoare.v1', 'meet.v1', 'daily.v1', 'raboj.v1', 'palinca.v1', 'vorbe.v1', 'joc.v1', 'incuietori.v1', 'boabe.v1', 'provocare.v1', 'album.v1'];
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
