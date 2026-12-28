// kinds/saizecisase.js
// What the table shows and says for Sixty-six.

import { T } from '../text.js';
import { DECK_24, pointsOf, sortCards, suitOf } from '../deck.js';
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
  main: ['target'],
  house: ['gathered'],
  short: { target: 3 }, // at the fair
  seats: () => 2,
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

  boxes: (v) => [{ label: T.table.trump, suit: v.trump }],
  line: (v) => T.table.round(...v.points),
  tag: () => null,
  pile: (v) => ({ count: v.left, up: v.up, closed: !!v.closed }),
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
      if (v.hand.some((card) => suitOf(card) === asked)) return T.table.asks(names[1], asked);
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
    const calls = [0, 1].map((s) => state.calls.filter((c) => c.seat === s).reduce((sum, c) => sum + c.points, 0) - state.waiting[s]);
    return {
      title: W.title(winner === 0),
      intro: W.how(how, names[winner], winner === 0),
      rows: [
        calls.some(Boolean) && [T.round.calls, calls],
        [T.round.total, points],
      ],
      change,
      note: W.note,
    };
  },
  mood: (state) => ({ seat: 1, glad: state.summary.winner === 1 }),
};
