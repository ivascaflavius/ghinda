// kinds/popa.js
// What the table shows and says for Popa prostu'.

import { T } from '../text.js';
import { rankOf, sortCards } from '../deck.js';
import * as Rules from '../games/popa.js';
import { chooseMove } from '../ai/popa.js';
import { next } from './american.js';

const W = T.games.popa.table;
const { DECK, POPA, WORD } = Rules;
const letters = (n) => WORD.slice(0, n).split('').join(' ');

export default {
  id: 'popa',
  Rules,
  chooseMove,
  solo: true,
  live: true, // everybody may knock at any moment
  quick: true, // one tap is enough, whatever the settings say
  deck: DECK,
  packets: [1, 1, 1, 1, 1], // how many cards at a time
  main: ['pace', 'target'],
  house: [],
  short: { target: 2 },
  seats: () => 4,
  sort: (cards) => [...sortCards(cards.filter((c) => c !== POPA)).sort((a, b) => cards.filter((c) => rankOf(c) === rankOf(b)).length - cards.filter((c) => rankOf(c) === rankOf(a)).length || rankOf(a).localeCompare(rankOf(b))), ...cards.filter((c) => c === POPA)],
  plays: () => [],
  best: () => null,
  cards: (v) => (v.phase === 'play' && v.turn === 0 ? v.hand : []),
  pair: () => false,
  slam: () => 0,

  purse: (v, seat) => letters(v.score[seat]) || '–',
  letters: (v, seat) => ({ word: WORD.slice(0, v.options.target), got: v.score[seat] }),
  open: (v, seat) => v.shown?.[seat],
  boxes: () => [],
  line: (v) => W.word(letters(v.options.target)),
  tag(v, seat) {
    if (v.phase === 'summary') return v.summary.change[seat] ? { text: `+${v.summary.change[seat]}` } : null;
    const at = v.knocks.indexOf(seat);
    return at < 0 ? null : { text: `${at + 1}.`, high: !at };
  },
  panel(v, names) {
    if (v.phase !== 'summary') return { buttons: [{ label: W.knock, sign: 'bat', move: { type: 'knock', seat: 0 }, kind: 'red big', disabled: v.knocks.includes(0) }] };
    const { how, last, popa, change } = v.summary;
    const name = (seat) => (seat === 0 ? T.you : names[seat]);
    const said = { last: W.last(name(last), last === 0), wrong: W.wrong(name(last), last === 0), long: W.long }[how];
    return { title: [said, how === 'last' && popa !== last && change[popa] ? W.hadPopa(name(popa), popa === 0) : null].filter(Boolean).join(' '), buttons: [next(v)] };
  },
  status(v) {
    if (v.phase === 'knock') return v.knocks.includes(0) ? '' : W.hurry;
    return Rules.hasFour(v.hand) ? W.four : W.pass;
  },
  why: () => W.wait,
  hint: () => 'popa',
  react: (before, after, seat, move, names) => ({ sound: before.knocks.length ? 'knuckles' : 'pound', say: W.knocked(names[seat]) }),
  moment: (before, after, seat, move) => (move.type === 'knock' && !before.knocks.length ? 'bate' : null),
  afterwards({ summary }) {
    if (summary.how === 'long') return null;
    const seat = summary.change.findIndex((c, i) => c && i);
    return seat > 0 ? { seat, moment: 'runda_rea' } : null;
  },
  tense: (v) => v.phase === 'knock' || Rules.mostAlike(v.hand) >= 3,
  // One loses, the others don't.
  won: ({ loser }) => loser !== 0,
  glad: ({ loser }, seat) => loser !== seat,
  title: ({ loser }, names) => (loser === 0 ? W.youAre : W.is(names[loser])),
  // On the tally stick, for a whole game.
  notches: ({ score }, won) => ({ popa: won && score[0] === 0 }),
};
