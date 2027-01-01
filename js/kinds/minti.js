// kinds/minti.js
// What the table shows and says for Minți!.

import { T } from '../text.js';
import { DECK_32, RANKS, rankOf, suitOf } from '../deck.js';
import * as Rules from '../games/minti.js';
import { chooseMove } from '../ai/minti.js';
import { toldOfLies } from '../hans.js';
import { next } from './american.js';
import { letterOf } from '../franceze.js';

const W = T.games.minti.table;
const { WORTH } = Rules;

export default {
  id: 'minti',
  Rules,
  chooseMove,
  solo: true,
  corn: true,
  staked: true, // kernels are put at stake, not gathered up to a number
  still: true,
  deck: DECK_32,
  main: ['players'],
  house: [],
  short: {},
  seats: ({ players }) => players,
  sort: (cards) => cards,
  // The card being talked about, its face down.
  plays: (v) => (v.claim !== null ? [{ seat: v.claimer, card: `x${v.log.length}`, hidden: true }] : []),
  best: () => null,
  cards: () => [],
  pair: () => false,
  slam: () => 0,

  purse: (v, seat) => String(v.purse[seat]),
  boxes: () => [],
  line: (v) => T.table.pack(v.left),
  tag(v, seat) {
    if (v.purse[seat] <= 0) return { text: W.out };
    return v.claimer === seat && v.claim !== null ? { text: W.says(T.ranks[v.claim]), high: true } : null;
  },
  // What can still be true, for those who like to count.
  strip: (v) => RANKS.map((rank) => ({ label: letterOf(rank), left: 4 - v.known.filter((card) => rankOf(card) === rank).length })),
  panel(v, names) {
    if (v.phase === 'summary') return { title: v.winner === 0 ? W.youWon : W.won(names[v.winner]), buttons: [next(v)] };
    if (v.claim === null) return { title: W.whatIsIt, note: W.whatFor, wide: true, buttons: RANKS.map((rank) => ({ label: T.ranks[rank], card: `${suitOf(v.hand[0])}-${rank}`, corn: WORTH[rank], left: 4 - v.known.filter((card) => rankOf(card) === rank).length, move: { type: 'claim', rank }, ...(rankOf(v.hand[0]) === rank ? { kind: 'plaque true', note: W.truth } : { kind: 'plaque' }) })) };
    return { title: W.claims(names[v.claimer], T.ranks[v.claim], WORTH[v.claim]), buttons: [{ label: W.believe, sign: 'cred', move: { type: 'believe' } }, { label: W.accuse, sign: 'minti', note: W.stake(WORTH[v.claim]), move: { type: 'accuse' }, kind: 'red' }] };
  },
  status: (v) => (v.claim === null ? W.yours : ''),
  why: () => W.yours,
  hint: (v) => {
    if (v.phase !== 'play') return null;
    return v.claim === null ? 'claim' : 'accuse';
  },
  react(before, after, seat, move, names) {
    if (move.type === 'claim') return { sound: 'card', say: `${names[seat]}: ${T.ranks[move.rank]}` };
    const settled = after.log.length > before.log.length;
    if (move.type === 'believe') return settled ? { sound: 'corn', say: W.believed(names[before.claimer]) } : { say: `${names[seat]}: ${W.believe}` };
    const { lied, seat: claimer } = after.log.at(-1);
    return { announce: (lied ? W.lied : W.honest)(names[claimer], claimer === 0), sound: 'pound', then: lied ? 'caught' : 'honest' };
  },
  moment(before, after, seat, move, tell) {
    if (move.type === 'claim') return tell ? 'gol' : 'spune';
    return move.type === 'accuse' ? 'acuza' : null;
  },
  // An ace that has only one or two people left to believe it.
  tense: (v) => v.phase === 'play' && v.claim !== null && WORTH[v.claim] >= 4,
  // A lie shows, but not always, and now and then the truth looks like one.
  tells: (before, move, random) => move.type === 'claim' && random() < (rankOf(before.card) !== move.rank ? 0.65 : 0.15),
  // The card is turned over, or put away, before anything else happens.
  show(before, after) {
    if (after.log.length === before.log.length) return null;
    const { seat, card, by, lied } = after.log.at(-1);
    if (!card) return { plays: [{ seat, card: `x${before.log.length}`, hidden: true }], ms: 650, to: seat };
    const loser = lied ? seat : by;
    return { plays: [{ seat, card }], turned: true, ms: 2300, to: lied ? by : seat, moment: loser ? { seat: loser, moment: 'prins' } : null };
  },
  records: (state) => ({ lies: state.fooled[0] }),
  // On the tally stick: for a whole game, and for a round or one move in it.
  notches: (state, won) => ({ asul: Rules.falseAces(state) >= 3, cinstit: won && Rules.onlyTruth(state) }),
  notchesNow: ({ log }, over) => ({ prinsi: over && log.filter((e) => e.by === 0 && e.lied).length >= 4 }),
  told: toldOfLies, // what Hans says of the whole game
  faceless: true, // there are no cards of the player's own to be read
};
