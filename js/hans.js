// hans.js
// What Hans has to say once a game is over. At Twenty-one he goes by the
// chances, from what could be seen at that moment. At Minți! nobody can say
// what was right, so he only counts, and says when a claim couldn't be true.

import { DECK_32, rankOf } from './deck.js';
import * as Rules from './games/douazecisiunu.js';

const { isBust, isFire, total, valueOf } = Rules;
const VALUES = [2, 3, 4, 7, 8, 9, 10, 11];
const ENOUGH = 0.2; // of the stake, on average, before it's worth saying
const STAYS = 14; // from here on, most people stop

/** Every card the player took or didn't at Twenty-one, [{ view, drew }]. */
export function draws(state) {
  const { hands, bank, bets } = state;
  const mine = hands[0];
  if (state.phase !== 'summary' || mine.length < 2 || isFire(mine)) return [];
  if (bank === 0 && !hands.some((hand, i) => bets[i] && !isBust(hand) && !isFire(hand))) return [];
  const { length } = hands;
  const turnOf = (seat) => (seat - bank + length - 1) % length; // the bank comes last
  const out = [];
  for (let n = 2; n <= mine.length; n++) {
    const now = mine.slice(0, n);
    if (total(now) >= 21) break;
    const then = hands.map((hand, i) => (i === 0 ? now : turnOf(i) < turnOf(0) ? hand : hand.slice(0, 2)));
    out.push({ view: Rules.view({ ...state, phase: 'play', turn: 0, hands: then, summary: null, winner: null }, 0), drew: n < mine.length });
  }
  return out;
}

// Goes through what can come next: each value, how likely, and what's left then.
function eachNext(left, then) {
  const all = left.reduce((a, b) => a + b);
  let sum = 0;
  left.forEach((n, i) => { if (n) sum += (n / all) * then(VALUES[i], left.map((m, k) => (k === i ? m - 1 : m))); });
  return sum;
}
const remember = (fn) => { const known = new Map(); return (n, left, ...rest) => { const key = `${n}|${left}|${rest}`; if (!known.has(key)) known.set(key, fn(n, left, ...rest)); return known.get(key); }; };

// What one kernel at stake brings on average if the player stops, or draws and
// then goes on as well as possible.
function worthOf({ hand, shown, bank, bets, seat }) {
  const seen = shown.flat().filter(Boolean);
  const free = DECK_32.filter((card) => !seen.includes(card));
  const left = VALUES.map((value) => free.filter((card) => valueOf(card) === value).length);
  let stop;
  if (seat !== bank) {
    // The bank has one card open and draws up to 17. It takes what's equal.
    const plays = remember((has, rest, mine, first) => {
      if (has > 21) return first ? -1 : 1;
      if (has >= 17) return has >= mine ? -1 : 1;
      return eachNext(rest, (value, after) => plays(has + value, after, mine, false));
    });
    const open = valueOf(shown[bank][0]);
    stop = remember((mine, rest) => eachNext(rest, (value, after) => plays(open + value, after, mine, true)));
  } else {
    // Those who stopped have that many cards, and enough of them to stay with.
    const others = shown.map((cards, i) => ({ n: cards.length, bet: bets[i], in: i !== seat && bets[i] && cards.includes(null) })).filter((one) => one.in);
    const stake = others.reduce((sum, { bet }) => sum + bet, 0);
    const spread = (n) => {
      const chances = new Array(22).fill(0);
      const go = (k, has, rest, chance) => {
        if (!k) { if (has >= STAYS && has <= 21) chances[has] += chance; return; }
        if (has >= STAYS + 2) return;
        eachNext(rest, (value, after) => { go(k - 1, has + value, after, chance * (rest[VALUES.indexOf(value)] / rest.reduce((a, b) => a + b))); return 0; });
      };
      go(n, 0, left, 1);
      const all = chances.reduce((a, b) => a + b) || 1;
      return chances.map((c) => c / all);
    };
    const hands = others.map(({ n, bet }) => ({ bet, spread: spread(n) }));
    stop = remember((mine) => hands.reduce((sum, { bet, spread: list }) => sum + bet * list.reduce((all, chance, has) => all + chance * (has <= mine ? 1 : -1), 0), 0) / (stake || 1));
  }
  const draw = remember((mine, rest) => eachNext(rest, (value, after) => {
    const now = mine + value;
    if (now > 21) return -1;
    return now === 21 ? stop(now, after) : Math.max(stop(now, after), draw(now, after));
  }));
  const mine = total(hand);
  return { stop: stop(mine, left), draw: draw(mine, left), out: free.filter((card) => mine + valueOf(card) > 21).length / free.length };
}

/** What cost the most in a deal of Twenty-one: { total, drew, out, loss } or
 *  null, out being how many of the cards that could come were too many. */
export function turnedAt21(state) {
  let worst = null;
  for (const { view, drew } of draws(state)) {
    const { stop, draw, out } = worthOf(view);
    const loss = drew ? stop - draw : draw - stop;
    if (loss >= ENOUGH && loss > (worst?.loss ?? 0)) worst = { total: total(view.hand), drew, out, loss };
  }
  return worst;
}

/** A game of Minți! in numbers, and the claims worth seeing again:
 *  { claims, lied, caught, accused, right, believed, from, impossible,
 *    list: [{ what: 'caught' | 'believed' | 'wrong', seat, by, rank, card, impossible }] } */
export function toldOfLies({ log, drawn, purse }) {
  const n = purse.length;
  const at = new Array(n).fill(0);
  const known = new Set();
  const told = { claims: 0, lied: 0, caught: 0, accused: 0, right: 0, believed: 0, impossible: 0, list: [] };
  const from = new Array(n).fill(0);
  for (const { seat, rank, by } of log) {
    const card = drawn[seat][at[seat]++];
    const lied = rankOf(card) !== rank;
    const note = (what, more) => told.list.push({ what, seat, by, rank, card, impossible: false, ...more });
    if (seat === 0) {
      told.claims++;
      if (lied) told.lied++;
      if (lied && by !== null) { told.caught++; note('caught'); }
    } else if (by === 0) {
      told.accused++;
      if (lied) told.right++; else note('wrong');
    } else if (lied && (by === null || n - seat < (by - seat + n) % n)) {
      // The player was asked, and let it pass.
      const impossible = [...known].filter((one) => rankOf(one) === rank).length === 4;
      told.believed++;
      from[seat]++;
      if (impossible) told.impossible++;
      note('believed', { impossible });
    }
    if (seat === 0 || by !== null) known.add(card);
  }
  const most = Math.max(...from);
  return { ...told, from: most > 1 && from.filter((k) => k === most).length === 1 ? { seat: from.indexOf(most), all: most === told.believed } : null };
}

/** What Hans was in a game that he played himself, so that he can say something
 *  about it before he judges it. won, his: whether the player and he won. */
export const roleOf = ({ mate, won, his }) => (mate ? (won ? 'together' : 'both') : his ? 'winner' : won ? 'beaten' : 'neither');

/** Rounds gone over, [{ deal, loss, ... } or { deal, loss: 0 }], put together. */
export function sumUp(rounds) {
  const wrong = rounds.filter(({ loss }) => loss > 0);
  return { rounds: rounds.length, clean: rounds.length - wrong.length, worst: wrong.reduce((a, b) => (!a || b.loss > a.loss ? b : a), null) };
}
