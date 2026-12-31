// habits.js
// "Cum joci tu": what somebody says and what they make at Cruce, with whom
// they win, and what Hans keeps finding at the games of tricks. Saved as sums, never game by game,
// and since 1.29 also week by week, to see where it's going.

import { fit, load, save } from './settings.js';
import { weekOf } from './evening.js';

const NAME = 'joc.v1';
export const ENOUGH = 3; // rounds, before anything is said about them
const read = () => fit(load(NAME), { bids: [0, 0, 0, 0], mates: {}, slips: {}, seen: 0, clean: 0, last: null, weeks: {}, more: {} });
// What Hans found at Cruce lies where it always has, and at the others in more.
const eyeOn = (all, game) => (game === 'cruce' ? all : { slips: {}, seen: 0, clean: 0, last: null, ...all.more[game] });
const roundsOf = (game) => (game === 'cruce' ? 'rounds' : `rounds.${game}`);

const KEPT = 60; // weeks
// One more in the week of a day. what: a game, or 'bids' and 'rounds' at Cruce.
function inWeek(all, day, what, good) {
  if (!day) return all.weeks;
  const week = weekOf(day);
  const [n, of] = all.weeks[week]?.[what] ?? [0, 0];
  const weeks = { ...all.weeks, [week]: { ...all.weeks[week], [what]: [n + (good ? 1 : 0), of + 1] } };
  return Object.fromEntries(Object.entries(weeks).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-KEPT));
}
/** After any game. */
export function noteGame(game, won, day) {
  const all = read();
  save(NAME, { ...all, weeks: inWeek(all, day, game, won) });
}

/** After a round in which the player bid the most: said, made, and whether it was kept. */
export function noteBid({ bid, made, kept }, day) {
  const all = read();
  const [n, said, did, held] = all.bids;
  save(NAME, { ...all, bids: [n + 1, said + bid, did + made, held + (kept ? 1 : 0)], weeks: inWeek(all, day, 'bids', kept) });
}
/** After a game in teams. */
export function noteMate(id, won) {
  const all = read();
  const [wins, games] = all.mates[id] ?? [0, 0];
  save(NAME, { ...all, mates: { ...all.mates, [id]: [wins + (won ? 1 : 0), games + 1] } });
}
/** What Hans found in a round, or null. Each round counts once. */
export function noteSlip(round, slip, day, game = 'cruce') {
  const all = read();
  const { last, seen, clean, slips } = eyeOn(all, game);
  if (last === round) return;
  const now = { last: round, seen: seen + 1, clean: clean + (slip ? 0 : 1), slips: slip ? { ...slips, [slip]: (slips[slip] ?? 0) + 1 } : slips };
  save(NAME, { ...all, ...(game === 'cruce' ? now : { more: { ...all.more, [game]: now } }), weeks: inWeek(all, day, roundsOf(game), !slip) });
}

/** { bids: null or { n, said, made, kept, verdict }, mates: [{ id, won, played }], seen, clean, slip, times },
 *  the last four at one game. */
export function habits(game = 'cruce') {
  const all = read();
  const { bids: [n, said, made, kept], mates } = all;
  const { slips, seen, clean } = eyeOn(all, game);
  const [slip, times] = Object.entries(slips).sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  const gap = (made - said) / n;
  return {
    bids: n ? { n, said: said / n, made: made / n, kept, verdict: n < ENOUGH ? 'putin' : kept / n < 0.6 ? 'mult' : gap >= 1.2 ? 'sfios' : 'bine' } : null,
    mates: Object.entries(mates).map(([id, [won, played]]) => ({ id, won, played })).sort((a, b) => b.won / b.played - a.won / a.played || b.played - a.played),
    seen, clean, slip: seen >= ENOUGH && times > 1 ? slip : null, times,
  };
}

export const COLUMNS = 12;
const RECENT = 4; // columns, against all those before them
const LEAST = 5; // games on either side, before they're compared
const isGame = (what) => what !== 'bids' && !what.startsWith('rounds');
const before = (monday, n) => { const date = new Date(`${monday}T12:00:00Z`); date.setUTCDate(date.getUTCDate() - 7 * n); return date.toISOString().slice(0, 10); };
function monthBefore(month, n) {
  const at = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 - n;
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}`;
}
const add = (list) => list.reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]);

/** The last twelve weeks or months up to a day, the oldest first. by: 'weeks'
 *  or 'months', a week belonging to the month of its Monday. game: one of them,
 *  or null for all. { columns: [{ from, won, played }], trends: { games, bids,
 *  rounds: null or { then, now } in parts of 1 } } */
export function history(day, by = 'weeks', game = null) {
  const { weeks } = read();
  const now = weekOf(day);
  const names = Array.from({ length: COLUMNS }, (_, i) => (by === 'months' ? monthBefore(now.slice(0, 7), COLUMNS - 1 - i) : before(now, COLUMNS - 1 - i)));
  const within = names.map((name) => Object.entries(weeks).filter(([week]) => week.startsWith(name)).map(([, sums]) => sums));
  const count = (some) => within.map((list) => add(list.flatMap((sums) => Object.entries(sums).filter(([what]) => some(what)).map(([, pair]) => pair))));
  const games = count((what) => (game ? what === game : isGame(what)));
  const trend = (list) => {
    const [[a, all], [b, recent]] = [add(list.slice(0, -RECENT)), add(list.slice(-RECENT))];
    return all >= LEAST && recent >= LEAST ? { then: a / all, now: b / recent } : null;
  };
  return {
    columns: names.map((from, i) => ({ from, won: games[i][0], played: games[i][1] })),
    trends: { games: trend(games), bids: trend(count((what) => what === 'bids')), rounds: trend(count((what) => (game ? what === roundsOf(game) : what.startsWith('rounds')))) },
  };
}
/** Which games there's something about. */
export const gamesPlayed = () => [...new Set(Object.values(read().weeks).flatMap(Object.keys))].filter(isGame);
