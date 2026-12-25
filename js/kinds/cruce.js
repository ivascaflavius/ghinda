// kinds/cruce.js
// What the table shows and says for Cruce.

import { T } from '../text.js';
import { DECK_24, pointsOf, sortCards, suitOf } from '../deck.js';
import * as Rules from '../games/cruce.js';
import { chooseMove } from '../ai/cruce.js';

const W = T.games.cruce.table;

export default {
  id: 'cruce',
  Rules,
  chooseMove,
  deck: DECK_24,
  packets: [3, 3], // how many cards at a time
  main: ['target'],
  house: ['bidAfter', 'maxBid', 'mustBeat', 'callOn', 'leadByTwo'],
  short: { target: 5 }, // at the wedding
  seats: () => 4,
  sort: sortCards,
  fat: (card) => pointsOf(card) >= 10,
  big: (cards) => cards.reduce((sum, card) => sum + pointsOf(card), 0) >= 10,
  best: (plays, trump) => Rules.winning(plays, trump).card,
  cards: (v) => (v.phase === 'play' ? Rules.playable(v.hand, v.trick, v.trump, v.options.mustBeat) : []),
  pair: (v, card) => !!Rules.callFor(v.hand, card, v),
  // How hard a card comes down: 0 laid, 1 slammed, 2 with the fist.
  slam(before, { card }) {
    if (!before.trick.length || suitOf(card) !== before.trump || suitOf(before.trick[0].card) === before.trump) return 0;
    return before.trick.some((p) => pointsOf(p.card) >= 10) ? 2 : 1;
  },

  boxes: (v, names) => [
    v.bidder !== null && { label: names[v.bidder], value: W.said(v.bid, v.bidder === 0) },
    { label: T.table.trump, suit: v.trump, value: W.noTrump },
  ],
  line: (v) => (v.phase === 'bid' ? null : T.table.round(...v.points)),
  tag: (v, seat) => (v.phase === 'bid' && v.bids[seat] !== null ? { text: v.bids[seat] ? String(v.bids[seat]) : W.pass, high: v.bidder === seat } : null),

  panel(v) {
    if (v.phase !== 'bid') return null;
    const buttons = [{ label: W.pass, move: { type: 'bid', value: 0 }, kind: 'pass' }];
    for (let value = 1; value <= v.options.maxBid; value++) buttons.push({ label: String(value), move: { type: 'bid', value }, disabled: value <= v.bid });
    return { title: W.yourBid, buttons };
  },
  led: (card) => ({ suit: suitOf(card) }),
  status(v, names) {
    if (v.phase === 'bid') return '';
    if (!v.trump) return W.yourTrump;
    if (!v.trick.length) return T.table.yourLead;
    const asked = suitOf(v.trick[0].card);
    if (v.hand.some((card) => suitOf(card) === asked)) return T.table.asks(names[v.trick[0].seat], asked);
    return v.hand.some((card) => suitOf(card) === v.trump) ? T.table.voidCut(asked) : T.table.voidAny(asked);
  },
  why(v, card) {
    if (v.phase !== 'play') return T.table.wait;
    const asked = suitOf(v.trick[0].card);
    if (v.hand.some((c) => suitOf(c) === asked)) return suitOf(card) === asked ? T.table.beat : T.table.follow(asked);
    return suitOf(card) === v.trump ? T.table.beat : T.table.cut;
  },
  hint(v) {
    if (v.phase === 'bid') return 'bid';
    if (!v.trump) return 'trump';
    if (v.trick.length && Rules.playable(v.hand, v.trick, v.trump).length < v.hand.length) return 'follow';
    if (!v.trick.length && v.hand.some((card) => Rules.callFor(v.hand, card, v))) return 'call';
    return v.trick.length > 1 && Rules.winning(v.trick, v.trump).seat === 2 ? 'partner' : null;
  },
  // What a move that isn't a card sets off.
  react(before, after, seat, move, names) {
    if (after.dealNo !== before.dealNo) return { announce: W.redealt };
    return { moment: move.value ? 'licitez' : 'pas', sound: 'chalk', say: T.table.bidOf(names[seat], move.value || W.pass) };
  },

  summary(state, names) {
    const { points, change, team, bid, kept } = state.summary;
    const calls = [0, 1].map((t) => state.calls.filter((c) => c.seat % 2 === t).reduce((sum, c) => sum + c.points, 0));
    return {
      title: W.title(kept, team === 0),
      intro: state.bidder === 0 ? W.myBid(bid) : W.bid(names[state.bidder], bid),
      rows: [
        [T.round.cards, points.map((p, i) => p - calls[i])],
        calls.some(Boolean) && [T.round.calls, calls],
        calls.some(Boolean) && [T.round.total, points],
      ],
      change,
      note: W.note,
    };
  },
  // Who has something to say about it, and whether they're glad.
  mood: (state) => {
    const seat = state.bidder || 2;
    return { seat, glad: (seat % 2 === state.summary.team) === state.summary.kept };
  },
};
