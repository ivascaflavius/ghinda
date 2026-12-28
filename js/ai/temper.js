// ai/temper.js
// What each of them likes, when two cards are worth almost the same. How well
// they play stays as it was: only near ties are settled by it. Hans has no
// likes, he goes by the sum.

// what: how a card looks from where it's played:
//   lead: it begins the trick     high: from 0, the weakest, to 1
//   rich: what it's worth, 0 to 1 trump, seven, special: whether it is one
//   takes: it'd win the trick     mate: the trick is the partner's so far
//   lacks: somebody against them has none of its suit
//   late: how much of the round is over, 0 to 1
//   stop: not a card, but leaving it at that; close: the same for the pack
const LIKES = {
  florea: (c) => (c.stop ? -1 : c.close ? 1 : 0) + (c.lead ? c.high * 0.8 : 0) + (c.takes ? 0.9 : 0) + (c.seven ? 0.15 : 0) + (c.special ? 0.5 : 0),
  vasile: (c) => (c.stop ? 1 : 0) - c.high * 0.5 - (c.trump || c.seven ? 0.8 : 0) + (c.mate ? c.rich * 1.5 : 0),
  patru: (c) => (c.stop ? -0.6 : c.close ? 0.6 : 0) + (c.lead && c.trump ? 1.1 : 0) + (c.takes ? 0.5 + c.high * 0.6 : 0) + (c.special ? 0.8 : 0),
  ileana: (c) => (c.lacks ? 1.2 : 0) - (c.takes ? c.high * 0.3 : 0) + (c.mate ? c.rich * 0.6 : 0),
  hans: () => 0,
  aron: (c) => (c.high + (c.trump || c.seven || c.special ? 0.7 : 0)) * (c.late > 0.6 ? 1 : -1) + (c.stop ? 0.3 : 0),
};

/** The place of the choice: the best, or of those within `near` of it the one
 *  this person likes most. Also notes how close it was, since somebody who's
 *  in doubt takes longer. */
export function settle(worth, { id, note }, near, look) {
  const best = Math.max(...worth);
  const second = [...worth].sort((a, b) => b - a)[1] ?? -Infinity;
  if (note) note.doubt = Math.max(0, 1 - (best - second) / (near * 4));
  const like = LIKES[id];
  if (!like || id === 'hans') return worth.indexOf(best);
  let pick = -1;
  let most = -Infinity;
  worth.forEach((value, i) => {
    if (value < best - near) return;
    const score = like(look(i)) + (value - best) / near * 0.6;
    if (score > most) { most = score; pick = i; }
  });
  return pick;
}
