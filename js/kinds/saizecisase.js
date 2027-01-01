// kinds/saizecisase.js
// What the table shows and says for Sixty-six.

import { T } from '../text.js';
import { DECK_24, pointsOf, rankOf, sortCards, suitOf } from '../deck.js';
import * as Rules from '../games/saizecisase.js';
import { chooseMove } from '../ai/saizecisase.js';

const W = T.games.saizecisase.table;
const swapping = (v) => Rules.canSwap(v, v.hand, v.left, 0);

export default {
  id: 'saizecisase',
  Rules,
  chooseMove,
  deck: DECK_24,
  packets: [3, 3], // how many cards at a time
  main: ['players', 'target'],
  house: ['gathered'],
  short: { target: 3 }, // at the fair
  seats: ({ players = 2 }) => players,
  sort: sortCards,
  fat: (card) => pointsOf(card) >= 10,
  big: (cards) => cards.some((card) => pointsOf(card) >= 10),
  best: (plays, trump) => Rules.winning(plays, trump).card,
  cards: (v) => (v.phase === 'play' ? Rules.playable(v.hand, v.trick, v.trump, Rules.strict(v)) : []),
  pair: (v, card) => !!Rules.callFor(v.hand, card, v),
  // How hard a card comes down: 0 laid, 1 slammed, 2 with the fist.
  slam(before, { card }) {
    if (!before.trick.length || suitOf(card) !== before.trump || suitOf(before.trick[0].card) === before.trump) return 0;
    return before.trick.some((p) => pointsOf(p.card) >= 10) ? 2 : 1;
  },

  boxes: (v) => [
    { label: T.table.trump, suit: v.trump },
    // With four there's no pack to show it on, and everybody has seen it.
    v.counts.length === 4 && v.phase === 'play' && ![...v.tricks.flatMap((t) => t.cards), ...v.trick].some((p) => p.card === v.up) && { label: W.turned, value: T.ranks[rankOf(v.up)] },
  ],
  line: (v) => T.table.round(...v.points),
  tag: () => null,
  purse: (v, seat) => String(v.score[seat]),
  drawing: (players) => players < 4,
  pile: (v) => (v.counts.length < 4 ? { count: v.left, up: v.up, closed: !!v.closed } : null),
  // Small ones beside the pack: they can be used on any lead, and mostly aren't.
  actions: (v) => [
    swapping(v) && { label: W.swap, sign: 'schimb', move: { type: 'swap' } },
    Rules.canClose(v, v.left) && { label: W.close, sign: 'inchid', move: { type: 'close' } },
  ].filter(Boolean),
  panel: () => null,
  led: (card) => ({ suit: suitOf(card) }),
  status(v, names) {
    if (v.trick.length) {
      if (!Rules.strict(v)) return T.table.yourTurn;
      const asked = suitOf(v.trick[0].card);
      if (v.hand.some((card) => suitOf(card) === asked)) return T.table.asks(names[v.trick[0].seat], asked);
      return v.hand.some((card) => suitOf(card) === v.trump) ? T.table.voidCut(asked) : T.table.voidAny(asked);
    }
    return T.table.yourLead;
  },
  why(v, card) {
    const asked = suitOf(v.trick[0].card);
    if (v.hand.some((c) => suitOf(c) === asked)) return suitOf(card) === asked ? T.table.beat : T.table.follow(asked);
    return T.table.cut;
  },
  hint(v) {
    if (v.trick.length) return Rules.strict(v) ? 'strict66' : 'free66';
    if (swapping(v)) return 'swap66';
    if (v.hand.some((card) => Rules.callFor(v.hand, card, v))) return 'call66';
    return v.taken[0] && Rules.canClose(v, v.left) ? 'close66' : null;
  },
  react: (before, after, seat, move, names) => (move.type === 'close'
    ? { announce: W.closed(names[seat], seat === 0), sound: 'pound', moment: 'inchide' }
    : { announce: W.swapped(names[seat], seat === 0), sound: 'card' }),

  summary(state, names) {
    const { points, change, winner, how } = state.summary;
    const players = state.hands.length;
    const calls = points.map((_, side) => state.calls.filter((c) => Rules.teamOf(c.seat, players) === side).reduce((sum, c) => sum + c.points, 0) - state.waiting[side]);
    return {
      title: W.title(change[0] > 0, players === 4),
      intro: players === 4 ? W.howTeams(how, winner === 0) : W.how(how, how === 'failed' ? names[state.closed.seat] : names[winner], how === 'failed' ? state.closed.seat !== 0 : winner === 0),
      rows: [
        calls.some(Boolean) && [T.round.calls, calls],
        [T.round.total, points],
      ],
      change,
      note: W.note(players === 2),
    };
  },
  mood: (state) => {
    const { change } = state.summary;
    if (change.length === 3) { const best = change.indexOf(Math.max(...change)); return { seat: best || 1, glad: best > 0 }; }
    const seat = state.hands.length === 4 ? 2 : 1;
    return { seat, glad: change[seat % 2] > 0 };
  },
  // On the tally stick, for a round or one move in it.
  notchesNow: (state, over) => ({
    inchis: over && state.closed?.seat === 0 && state.summary.change[0] > 0,
    patruzeci: state.calls.some((c) => c.seat === 0 && c.points === 40),
  }),
  goalOf: () => ({ value: Rules.GOAL, label: String(Rules.GOAL) }),
  trumps: true,
  costly: true, // the dearest of the tricks that were lost can be told
  locks: true,
  close: true, // it can be won by a single point
};
