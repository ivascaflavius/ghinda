// kinds/douazecisiunu.js
// What the table shows and says for Twenty-one.

import { T } from '../text.js';
import { DECK_32 } from '../deck.js';
import * as Rules from '../games/douazecisiunu.js';
import { chooseMove } from '../ai/douazecisiunu.js';
import { turnedAt21 } from '../hans.js';
import { next } from './american.js';

const W = T.games.douazecisiunu.table;
const { isBust, isFire, total } = Rules;
const sign = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));

export default {
  id: 'douazecisiunu',
  room: 5,
  Rules,
  chooseMove,
  solo: true,
  corn: true,
  staked: true, // kernels are put at stake, not gathered up to a number
  still: true, // the cards in the hand aren't for playing
  deck: DECK_32,
  main: ['players', 'target'],
  house: [],
  short: { target: 1 },
  seats: ({ players }) => players,
  sort: (cards) => cards,
  plays: () => [],
  best: () => null,
  cards: () => [],
  pair: () => false,
  slam: () => 0,

  purse: (v, seat) => String(v.purse[seat]),
  open: (v, seat) => v.shown[seat],
  boxes: (v, names) => [{ label: W.bank, value: v.bank === 0 ? T.you : names[v.bank] }],
  line: (v) => W.deal(Math.min(v.dealNo + 1, Rules.deals(v)), Rules.deals(v)),
  tag(v, seat) {
    if (v.out[seat]) return { text: W.out };
    if (v.phase === 'summary') return v.summary.change[seat] ? { text: sign(v.summary.change[seat]), high: v.summary.change[seat] > 0 } : null;
    const hand = v.shown[seat];
    if (hand.length && !hand.includes(null) && isFire(hand)) return { text: W.fire, high: true };
    if (hand.length && !hand.includes(null) && isBust(hand)) return { text: W.bust };
    if (v.done[seat] && v.phase === 'play') return { text: W.stays };
    return v.bets[seat] ? { text: W.bet(v.bets[seat]) } : null;
  },
  pile: (v) => ({ count: v.left }),
  panel(v, names) {
    if (v.phase === 'summary') {
      const mine = v.summary.change[0];
      const bank = v.shown[v.bank] ?? [];
      const said = bank.length ? W.bankHas(v.bank === 0 ? null : names[v.bank], isFire(bank) ? W.fire : total(bank)) : '';
      return { title: [said, W.result(mine)].filter(Boolean).join(' '), buttons: [next(v)] };
    }
    if (v.phase === 'bet') return { title: W.howMuch, buttons: Rules.BETS.map((value) => ({ label: String(value), move: { type: 'bet', value }, disabled: value > v.purse[0] })) };
    return { title: v.bank === 0 ? W.youBank(total(v.hand)) : W.youHave(total(v.hand)), buttons: [{ label: W.draw, sign: 'trag', move: { type: 'draw' } }, { label: W.stop, sign: 'stau', move: { type: 'stop' }, kind: 'pass' }] };
  },
  status: () => '',
  why: () => W.noPlay,
  hint: (v) => {
    if (v.phase === 'bet') return 'bet21';
    return v.phase === 'play' ? (v.bank === 0 ? 'bank21' : 'draw21') : null;
  },
  react(before, after, seat, move, names) {
    if (move.type === 'bet') return { sound: 'corn', say: `${names[seat]}: ${W.bet(move.value)}` };
    if (move.type === 'draw') return { sound: isFire(after.hands[seat]) ? 'pound' : 'draw', say: W.draws(names[seat]) };
    return { sound: 'tap', say: W.stopped(names[seat]) };
  },
  moment(before, after, seat, move) {
    if (move.type === 'draw' && isBust(after.hands[seat])) return 'pierde_mana';
    return null;
  },
  tense: (v) => v.phase === 'play' && v.turn === 0 && total(v.hand) >= 14,
  // Once everything is open, whoever won or lost most has something to say.
  afterwards(state) {
    const { change } = state.summary;
    const seat = change.map((c, i) => [Math.abs(c), i]).filter(([c, i]) => c && i).sort((a, b) => b[0] - a[0])[0]?.[1];
    return seat ? { seat, moment: change[seat] > 0 ? 'runda_buna' : 'runda_rea' } : null;
  },
  // On the tally stick, for a round or one move in it.
  notchesNow: ({ hands }, over) => ({
    douazeci: over && hands[0].length >= 4 && total(hands[0]) === 21,
    foc: isFire(hands?.[0] ?? []),
  }),
  lookBack: turnedAt21, // what Hans finds in a round, at once
  close: true, // it can be won by a single point
};
