// kinds/septic.js
// What the table shows and says for Șeptic.

import { T } from '../text.js';
import { DECK_32, RANKS, SUITS, rankOf, suitOf } from '../deck.js';
import * as Rules from '../games/septic.js';
import { chooseMove } from '../ai/septic.js';

const W = T.games.septic.table;
const ORDER = ['7', ...RANKS.slice(0, 7)];

export default {
  id: 'septic',
  Rules,
  chooseMove,
  deck: DECK_32,
  packets: [2, 2], // how many cards at a time
  main: ['players', 'target'],
  house: ['gathered'],
  short: { target: 1, players: 4 }, // at the fair
  seats: ({ players }) => players,
  cutTo: ({ options }) => (options.players === 3 ? 30 : 32),
  // Suits mean nothing here, so the same ranks stay together.
  sort: (cards) => [...cards].sort((a, b) => ORDER.indexOf(rankOf(a)) - ORDER.indexOf(rankOf(b)) || SUITS.indexOf(suitOf(a)) - SUITS.indexOf(suitOf(b))),
  fat: (card) => Rules.worth(card) > 0,
  big: (cards) => cards.some((card) => Rules.worth(card)),
  best: (plays, trump, players) => Rules.winning(plays, players).card,
  cards: (v) => (v.phase !== 'play' ? [] : v.hand.filter((card) => !Rules.mayGoOn(v) || Rules.cuts(card, v.trick, v.options.players))),
  pair: () => false,
  // How hard a card comes down: 0 laid, 1 slammed, 2 with the fist.
  slam(before, { card }) {
    if (!before.trick.length || rankOf(card) !== '7' || rankOf(before.trick[0].card) === '7') return 0;
    return before.trick.some((p) => Rules.worth(p.card)) ? 2 : 1;
  },

  purse: (v, seat) => String(v.score[seat]),
  boxes: () => [],
  line: (v) => T.table.round(...v.points),
  tag: () => null,
  pile: (v) => ({ count: v.left }),
  panel: (v) => (Rules.mayGoOn(v) ? { title: W.goOn, buttons: [{ label: W.stop, sign: 'stau', move: { type: 'stop' }, kind: 'pass' }] } : null),
  led: (card) => ({ rank: rankOf(card) }),
  status: (v, names) => {
    if (Rules.mayGoOn(v)) return '';
    return v.trick.length ? T.table.asksRank(names[v.trick[0].seat], rankOf(v.trick[0].card)) : T.table.yourLead;
  },
  why: () => W.mustCut,
  hint(v) {
    if (Rules.mayGoOn(v)) return 'more';
    if (!v.trick.length) return 'lead7';
    return v.hand.some((card) => Rules.cuts(card, v.trick, v.options.players)) && Rules.teamOf(Rules.winning(v.trick, v.options.players).seat, v.options.players) ? 'cut7' : null;
  },
  react: (before, after, seat, move, names) => ({ say: W.stopped(names[seat]) }),

  summary(state, names) {
    const { points, change } = state.summary;
    if (points.length === 3) return { title: W.titleOf(change.indexOf(1), names[change.indexOf(1)]), rows: [[W.points, points]], change, note: W.noteThree };
    const how = Math.sign(points[0] - points[1]);
    return { title: W.title(how), rows: [[W.points, points]], change, note: W.note };
  },
  mood: (state) => {
    if (state.options.players === 3) {
      const best = state.summary.change.indexOf(1);
      return best < 0 ? null : { seat: best || 1, glad: best > 0 };
    }
    const seat = state.options.players === 4 ? 2 : 1;
    const { points } = state.summary;
    return points[0] === points[1] ? null : { seat, glad: points[seat % 2] > 4 };
  },
  // On the tally stick, for a round or one move in it.
  notchesNow: ({ points }, over) => ({ opt: over && points[0] === 8 }),
  locks: true,
  close: true, // it can be won by a single point
};
