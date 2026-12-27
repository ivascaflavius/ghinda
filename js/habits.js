// habits.js
// "Cum joci tu": what somebody says and what they make at Cruce, with whom
// they win, and what Hans keeps finding. Saved as sums, never game by game.

import { load, save } from './settings.js';

const NAME = 'joc.v1';
export const ENOUGH = 3; // rounds, before anything is said about them
const read = () => ({ bids: [0, 0, 0, 0], mates: {}, slips: {}, seen: 0, clean: 0, last: null, ...load(NAME) });

/** After a round in which the player bid the most: said, made, and whether it was kept. */
export function noteBid({ bid, made, kept }) {
  const all = read();
  const [n, said, did, held] = all.bids;
  save(NAME, { ...all, bids: [n + 1, said + bid, did + made, held + (kept ? 1 : 0)] });
}
/** After a game in teams. */
export function noteMate(id, won) {
  const all = read();
  const [wins, games] = all.mates[id] ?? [0, 0];
  save(NAME, { ...all, mates: { ...all.mates, [id]: [wins + (won ? 1 : 0), games + 1] } });
}
/** What Hans found in a round, or null. Each round counts once. */
export function noteSlip(round, slip) {
  const all = read();
  if (all.last === round) return;
  save(NAME, { ...all, last: round, seen: all.seen + 1, clean: all.clean + (slip ? 0 : 1), slips: slip ? { ...all.slips, [slip]: (all.slips[slip] ?? 0) + 1 } : all.slips });
}

/** { bids: null or { n, said, made, kept, verdict }, mates: [{ id, won, played }], seen, clean, slip, times } */
export function habits() {
  const { bids: [n, said, made, kept], mates, slips, seen, clean } = read();
  const [slip, times] = Object.entries(slips).sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  const gap = (made - said) / n;
  return {
    bids: n ? { n, said: said / n, made: made / n, kept, verdict: n < ENOUGH ? 'putin' : kept / n < 0.6 ? 'mult' : gap >= 1.2 ? 'sfios' : 'bine' } : null,
    mates: Object.entries(mates).map(([id, [won, played]]) => ({ id, won, played })).sort((a, b) => b.won / b.played - a.won / a.played || b.played - a.played),
    seen, clean, slip: seen >= ENOUGH && times > 1 ? slip : null, times,
  };
}
