// path.js
// How the score went, from the start of a game to its end. Kept with the game
// as it's played, since the rules only know how it stands now.

// Told letter by letter, Popa prostu' has no score to follow.
const FOLLOWED = ['cruce', 'septic', 'american', 'saizecisase', 'douazecisiunu', 'minti'];
export const LEAST = 3; // points, the start among them, or there's nothing to see

/** path: { at, points: [[score by side]] } or undefined. The same path, or a
 *  longer one. A game saved before this existed has none, and gets none. */
export function follow(path, state) {
  if (!FOLLOWED.includes(state.game)) return path;
  const { score } = state;
  if (!path) return score.every((n) => n === score[0]) && !state.summary && !state.log?.length ? { at: 0, points: [[...score]] } : path;
  // At Minți! every card that's told may move the kernels, elsewhere each round does.
  const at = state.log ? state.log.length : state.dealNo + 1;
  if (at <= path.at || (!state.log && !['summary', 'over'].includes(state.phase))) return path;
  return { at, points: [...path.points, [...score]] };
}

/** From which point on the winner stayed ahead, if somebody else had been
 *  ahead before. Otherwise null. */
export function turnOf(points, winner) {
  const ahead = (row) => { const rest = Math.max(...row.filter((_, i) => i !== winner)); return Math.sign(row[winner] - rest); };
  const signs = points.map(ahead);
  const behind = signs.lastIndexOf(-1);
  return behind < 0 || signs.at(-1) <= 0 ? null : signs.indexOf(1, behind);
}

/** What the player's own line has to tell, where a score can fall: { back, value },
 *  the lowest point of a game won from below nothing, or { fell, by }, the round
 *  that cost most in one that was lost. Otherwise null. */
export function taleOf(points, won) {
  const mine = points.map((row) => row[0]);
  if (won) { const value = Math.min(...mine); return value < 0 ? { back: mine.lastIndexOf(value), value } : null; }
  const steps = mine.map((n, i) => (i ? n - mine[i - 1] : 0));
  const by = Math.min(...steps);
  return by < 0 ? { fell: steps.indexOf(by), by } : null;
}

/** Which scores of a side deserve a number, the most telling first: the lowest
 *  and the highest, then where the line turns, then the rest. The start and the
 *  end have theirs elsewhere, and what didn't change needs none. */
export function telling(line) {
  const [low, high] = [Math.min(...line), Math.max(...line)];
  const weight = (i) => (line[i] === low || line[i] === high ? 0 : Math.sign(line[i] - line[i - 1]) !== Math.sign(line[i + 1] - line[i]) ? 1 : 2);
  return line.map((_, i) => i).slice(1, -1).filter((i) => line[i] !== line[i - 1]).sort((a, b) => weight(a) - weight(b) || a - b);
}

/** Places for labels that belong at these heights, from 0 to 1, but need some
 *  room between them. */
export function spread(heights, gap) {
  const order = heights.map((at, i) => ({ at, i })).sort((a, b) => a.at - b.at);
  order.forEach((one, k) => { if (k) one.at = Math.max(one.at, order[k - 1].at + gap); });
  order.at(-1).at = Math.min(order.at(-1).at, 1);
  for (let k = order.length - 2; k >= 0; k--) order[k].at = Math.min(order[k].at, order[k + 1].at - gap);
  const places = [];
  order.forEach(({ at, i }) => { places[i] = at; });
  return places;
}
