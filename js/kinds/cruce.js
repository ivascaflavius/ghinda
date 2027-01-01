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
  packets: ({ options }) => (options.players === 3 ? [4, 4] : [3, 3]), // how many cards at a time
  main: ['players', 'target'],
  house: ['bidAfter', 'maxBid', 'mustBeat', 'callOn', 'leadByTwo', 'onSnow', 'double', 'gathered'],
  short: { players: 4, target: 5 }, // at the fair
  seats: ({ players = 4 }) => players,
  sort: sortCards, // the trumps at one end, once they're known
  fat: (card) => pointsOf(card) >= 10,
  big: (cards) => cards.reduce((sum, card) => sum + pointsOf(card), 0) >= 10,
  best: (plays, trump) => Rules.winning(plays, trump).card,
  cards: (v) => (v.phase === 'play' ? Rules.playable(v.hand, v.trick, v.trump, v.options.mustBeat, Rules.strict(v)) : []),
  pair: (v, card) => !!Rules.callFor(v.hand, card, v),
  // How hard a card comes down: 0 laid, 1 slammed, 2 with the fist.
  slam(before, { card }) {
    if (!before.trick.length || suitOf(card) !== before.trump || suitOf(before.trick[0].card) === before.trump) return 0;
    return before.trick.some((p) => pointsOf(p.card) >= 10) ? 2 : 1;
  },

  purse: (v, seat) => String(v.score[seat]),
  // Only two have a pack to draw from.
  drawing: (players) => players === 2,
  pile: (v) => (v.options.players === 2 ? { count: v.left } : null),
  boxes: (v, names) => [
    v.stake > 1 && { label: W.stake, value: W.times(v.stake) },
    v.bidder !== null && { label: names[v.bidder], value: W.said(v.bid, v.bidder === 0) },
    { label: T.table.trump, suit: v.trump, value: W.noTrump },
  ],
  line: (v) => (v.phase === 'bid' ? null : T.table.round(...v.points)),
  tag: (v, seat) => (v.phase === 'bid' && v.bids[seat] !== null ? { text: v.bids[seat] ? String(v.bids[seat]) : W.pass, high: v.bidder === seat } : null),

  panel(v) {
    if (Rules.takesAll(v, v.hand)) return { title: W.allMine, buttons: [{ label: W.layAll, sign: 'toate', move: { type: 'rest' } }] };
    if (v.phase !== 'bid') return null;
    // As many are still face down as there are to be seen.
    if (v.picking) return { title: W.howTrump, buttons: [{ label: W.look, sign: 'toate', move: { type: 'look' } }, ...v.hand.map((_, value) => ({ label: W.snowCard(value), sign: 'cards/verso-hans', move: { type: 'snow', value } }))] };
    const buttons = [{ label: W.pass, sign: 'pas', move: { type: 'bid', value: 0 }, kind: 'pass' }];
    for (let value = 1; value <= v.options.maxBid; value++) buttons.push({ label: String(value), move: { type: 'bid', value }, disabled: value <= v.bid });
    if (Rules.mayDouble(v, v.hand, 0)) buttons.push({ label: W.double, sign: 'schimb', move: { type: 'double' } });
    return { title: v.counts.length === 4 ? W.yourBid : W.myBidding, buttons };
  },
  led: (card) => ({ suit: suitOf(card) }),
  status(v, names) {
    if (v.phase === 'bid') return '';
    if (!v.trump) return W.yourTrump;
    if (!v.trick.length) return T.table.yourLead;
    if (!Rules.strict(v)) return T.table.anything;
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
    if (v.picking) return null;
    if (v.phase === 'bid') return v.counts.length === 4 ? 'bid' : 'bidAlone';
    if (!v.trump) return 'trump';
    if (v.trick.length && !Rules.strict(v)) return 'freeCruce';
    if (v.trick.length && Rules.playable(v.hand, v.trick, v.trump).length < v.hand.length) return 'follow';
    if (!v.trick.length && v.hand.some((card) => Rules.callFor(v.hand, card, v))) return 'call';
    return v.counts.length === 4 && v.trick.length > 1 && Rules.winning(v.trick, v.trump).seat === 2 ? 'partner' : null;
  },
  // What a move that isn't a card sets off.
  react(before, after, seat, move, names) {
    if (move.type === 'rest') return { announce: W.takesAll(names[seat], seat === 0), sound: 'pound', moment: 'ia' };
    if (move.type === 'double') return { announce: W.doubled(names[seat], seat === 0, after.stake), sound: 'knuckles' };
    if (move.type === 'look') return { say: W.looked(names[seat]) };
    if (move.type === 'snow') return { announce: W.snow(names[seat], seat === 0, after.snow.card), sound: 'slam' };
    if (after.dealNo !== before.dealNo) return { announce: W.redealt };
    return { moment: move.value ? 'licitez' : 'pas', sound: 'chalk', say: T.table.bidOf(names[seat], move.value || W.pass) };
  },

  // Everything that's left, down on the table together. Then each of the
  // others in turn lays down theirs, so it's seen what they had.
  show(before, after) {
    if (!after.claimed || before.claimed) return null;
    const { seat } = after.claimed;
    const players = before.hands.length;
    return { laid: before.hands.map((_, i) => (seat + i) % players).map((who) => ({ seat: who, cards: sortCards(before.hands[who]) })), to: seat };
  },

  summary(state, names) {
    const { points, change, team, bid, kept } = state.summary;
    const players = state.hands.length;
    const calls = points.map((_, t) => state.calls.filter((c) => Rules.teamOf(c.seat, players) === t).reduce((sum, c) => sum + c.points, 0));
    return {
      title: (players === 4 ? W.title : W.titleAlone)(kept, team === 0),
      intro: state.bidder === 0 ? W.myBid(bid) : W.bid(names[state.bidder], bid),
      rows: [
        [T.round.cards, points.map((p, i) => p - calls[i])],
        calls.some(Boolean) && [T.round.calls, calls],
        calls.some(Boolean) && [T.round.total, points],
      ],
      change,
      note: state.summary.stake > 1 ? W.noteTimes(state.summary.stake) : W.note,
    };
  },
  // One card of the player's that's worth a word from their partner: what cut
  // something rich, or what was rich and went to the others.
  remark({ tricks, trump, claimed }) {
    const own = tricks.slice(0, tricks.length - (claimed?.cards.length ?? 0)).map(({ cards, winner }) => {
      const mine = cards.find((p) => p.seat === 0).card;
      const rest = cards.filter((p) => p.seat % 2).reduce((sum, p) => sum + pointsOf(p.card), 0);
      const cutting = suitOf(mine) === trump && suitOf(cards[0].card) !== trump;
      const thrown = winner % 2 && pointsOf(mine) >= 10 && cards.at(-1).seat === 0 ? pointsOf(mine) : 0;
      return { card: mine, good: winner === 0 && cutting && rest >= 10, value: winner === 0 && cutting ? rest : thrown };
    }).filter(({ good, value }) => good || value >= 10);
    return own.sort((a, b) => b.value - a.value)[0] ?? null;
  },
  // Who has something to say about it, and whether they're glad.
  mood: (state) => {
    const players = state.hands.length;
    const seat = state.bidder || (players === 4 ? 2 : 1);
    return { seat, glad: (Rules.teamOf(seat, players) === state.summary.team) === state.summary.kept };
  },
  // On the tally stick: for a whole game, and for a round or one move in it.
  notches: ({ score }, won, points) => ({
    zero: won && Math.max(...score.slice(1)) <= 0,
    intoarcere: won && points.some(([mine, ...others]) => Math.max(...others) - mine >= 6),
  }),
  close: true,
  notchesNow: (state, over) => ({
    maini: over && state.tricks.length > 0 && state.tricks.every(({ winner }) => Rules.teamOf(winner, state.hands.length) === 0),
    licitatie: !!state.summary && state.bidder === 0 && state.bid >= 4 && state.summary.kept,
    patruzeci: state.calls.some((c) => c.seat === 0 && c.points === 40),
  }),
  // What the player bid in a round that's over, and what came of it.
  bidOf: ({ bidder, bid, summary: { made, kept } }) => (bidder === 0 ? { bid, made: made[0], kept } : null),
  // How far the points had to go.
  goalOf: ({ bid }) => ({ value: bid * Rules.LEVEL, label: T.path.bid(bid, bid * Rules.LEVEL) }),
  costly: true, // the dearest of the tricks that were lost can be told
  locks: true,
  trumps: true, // one suit beats the others, and it's shown as soon as it's known
};
