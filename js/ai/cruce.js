// ai/cruce.js
// How the others play Cruce in four; cruce-singur.js is for two or three. From what one player can see, deal the hidden
// cards many times over at random, play each deal to its end with simple
// habits, and take the choice that does best on average.
//
// It only ever receives view(), so it can't look at anybody's cards.

import { DECK_24, SUITS, cardOf, pointsOf, strengthOf, suitOf } from '../deck.js';
import { LEVEL, mayDouble, playable, takesAll } from '../games/cruce.js';
import { chooseAlone } from './cruce-singur.js';
import { careless } from './explore.js';
import { settle } from './temper.js';

// Inside, cards are numbers: suit * 6 + strength, 5 being the ace.
const CODE = Object.fromEntries(DECK_24.map((card) => [card, SUITS.indexOf(suitOf(card)) * 6 + strengthOf(card) - 3]));
const PTS = new Array(24).fill(0);
DECK_24.forEach((card) => { PTS[CODE[card]] = pointsOf(card); });
const suitNo = (c) => (c / 6) | 0;
const team = (seat) => seat & 1;

// What this player remembers: who had none of a suit, who holds the other half
// of a pair, and which cards are gone. A poor memory loses some of it.
function recall(view, profile, random) {
  const gone = new Set(view.trick.map((p) => CODE[p.card]));
  const none = [0, 1, 2, 3].map(() => [false, false, false, false]);
  const plays = [...view.tricks, { cards: view.trick }];
  plays.forEach(({ cards }, i) => {
    const fresh = i >= plays.length - 2; // the last trick is still on everyone's mind
    cards.forEach(({ seat, card }) => {
      const c = CODE[card];
      // Aces and tens are the ones people remember.
      if (fresh || random() < profile.memorie + (PTS[c] >= 10 ? 0.25 : 0)) gone.add(c);
      const asked = suitNo(CODE[cards[0].card]);
      if (suitNo(c) !== asked && (fresh || random() < profile.memorie)) {
        none[seat][asked] = true;
        const trump = SUITS.indexOf(view.trump);
        if (suitNo(c) !== trump) none[seat][trump] = true;
      }
    });
  });
  const holds = [];
  view.calls.forEach(({ seat, suit }) => ['4', '3'].forEach((rank) => {
    const c = CODE[cardOf(suit, rank)];
    if (seat !== view.seat && !plays.some(({ cards }) => cards.some((p) => CODE[p.card] === c))) holds.push([seat, c]);
  }));
  // The trump that was made without looking lay there for everybody to see.
  const seen = view.snow?.card && CODE[view.snow.card];
  if (seen >= 0 && view.snow.seat !== view.seat && !holds.some(([, c]) => c === seen) && !plays.some(({ cards }) => cards.some((p) => CODE[p.card] === seen))) holds.push([view.snow.seat, seen]);
  return { gone, none, holds };
}

// One way the hidden cards might lie.
function guess(view, mine, known, random) {
  const played = [0, 0, 0, 0];
  view.trick.forEach(({ seat }) => { played[seat] = 1; });
  const need = [0, 1, 2, 3].map((seat) => 6 - view.tricks.length - played[seat]);
  const hands = [[], [], [], []];
  hands[view.seat] = [...mine];
  const free = [];
  for (let c = 0; c < 24; c++) if (!known.gone.has(c) && !mine.includes(c)) free.push(c);
  known.holds.forEach(([seat, c]) => {
    const i = free.indexOf(c);
    if (i >= 0 && hands[seat].length < need[seat]) { hands[seat].push(c); free.splice(i, 1); }
  });
  for (let i = free.length - 1; i > 0; i--) { const j = (random() * (i + 1)) | 0; [free[i], free[j]] = [free[j], free[i]]; }
  // The cards that fit the fewest places go first.
  const fits = (seat, c) => hands[seat].length < need[seat] && !known.none[seat][suitNo(c)];
  const open = (c) => [0, 1, 2, 3].filter((seat) => fits(seat, c)).length;
  free.sort((a, b) => (open(a) || 9) - (open(b) || 9));
  const left = [];
  for (const c of free) {
    let pick = -1;
    let most = 0;
    for (let seat = 0; seat < 4; seat++) {
      if (!fits(seat, c)) continue;
      const chance = (need[seat] - hands[seat].length) * (0.5 + random());
      if (chance > most) { most = chance; pick = seat; }
    }
    if (pick < 0) left.push(c); else hands[pick].push(c);
  }
  for (let seat = 0; seat < 4; seat++) while (hands[seat].length < need[seat] && left.length) hands[seat].push(left.pop());
  return hands;
}

const beats = (c, best, trump) => (suitNo(c) === suitNo(best) ? c > best : suitNo(c) === trump);

function allowed(hand, trick, trump, best, mustBeat) {
  if (!trick.length) return hand;
  const asked = suitNo(trick[0]);
  let set = hand.filter((c) => suitNo(c) === asked);
  if (!set.length) set = hand.filter((c) => suitNo(c) === trump);
  if (!set.length) return hand;
  if (mustBeat) {
    const over = set.filter((c) => suitNo(c) === suitNo(best) && c > best);
    if (over.length) return over;
  }
  return set;
}

const least = (cards, trump) => cards.reduce((a, b) => {
  const cost = (c) => PTS[c] * 2 + (suitNo(c) === trump ? 7 : 0) + (c % 6) * 0.1;
  return cost(b) < cost(a) ? b : a;
});
const richest = (cards) => cards.reduce((a, b) => (PTS[b] > PTS[a] ? b : a));

// The habits used to play a guessed deal to its end.
function habit(hand, trick, trump, best, bestSeat, seat, options, random) {
  const can = allowed(hand, trick, trump, best, options.mustBeat);
  if (can.length === 1) return can[0];
  if (random() < 0.08) return can[(random() * can.length) | 0];
  if (!trick.length) {
    const pair = can.filter((c) => (c % 6 === 3 && hand.includes(c - 1)) || (c % 6 === 2 && hand.includes(c + 1)));
    if (pair.length) return pair.find((c) => suitNo(c) === trump) ?? pair[0];
    const aces = can.filter((c) => c % 6 === 5);
    if (aces.length) return aces[(random() * aces.length) | 0];
    return least(can, trump);
  }
  const over = can.filter((c) => beats(c, best, trump));
  const last = trick.length === 3;
  if (team(bestSeat) === team(seat) && (last || best % 6 === 5 || suitNo(best) === trump)) {
    const under = can.filter((c) => !beats(c, best, trump) && suitNo(c) !== trump);
    return richest(under.length ? under : can);
  }
  if (!over.length) return least(can, trump);
  if (last) { // take it, with as many points as possible, but not a big trump for nothing
    const same = over.filter((c) => suitNo(c) !== trump);
    return same.length ? richest(same) : least(over, trump);
  }
  const aces = over.filter((c) => c % 6 === 5 && suitNo(c) !== trump);
  if (aces.length) return aces[0];
  return trick.some((c) => PTS[c] >= 10) ? least(over, trump) : least(can, trump);
}

// Plays on from here. Returns both teams' card points, calls included.
function playOut(hands, trickSoFar, seatNow, trumpNow, points, called, first, options, random) {
  let trump = trumpNow;
  let seat = seatNow;
  const trick = trickSoFar.map((p) => p.c);
  let best = -1;
  let bestSeat = -1;
  trickSoFar.forEach(({ seat: s, c }) => { if (best < 0 || beats(c, best, trump)) { best = c; bestSeat = s; } });
  let forced = first;
  const done = [...called];
  while (true) {
    const hand = hands[seat];
    if (!hand.length) return points;
    const c = forced >= 0 ? forced : habit(hand, trick, trump, best, bestSeat, seat, options, random);
    forced = -1;
    const s = suitNo(c);
    if (trump < 0) trump = s;
    hand.splice(hand.indexOf(c), 1);
    const r = c % 6;
    if ((r === 3 || r === 2) && !done[s] && (!trick.length || options.callOn === 'any') && hand.includes(r === 3 ? c - 1 : c + 1)) {
      done[s] = true;
      points[team(seat)] += s === trump ? 40 : 20;
    }
    trick.push(c);
    if (best < 0 || beats(c, best, trump)) { best = c; bestSeat = seat; }
    if (trick.length === 4) {
      let sum = 0;
      for (const t of trick) sum += PTS[t];
      points[team(bestSeat)] += sum;
      seat = bestSeat;
      trick.length = 0;
      best = -1;
    } else seat = (seat + 1) % 4;
  }
}

// What a finished deal is worth to a team, in points of score. The small part
// settles choices that come out the same.
function worth(points, me, bidderTeam, bid) {
  const change = [0, 1].map((t) => {
    const made = Math.floor(points[t] / LEVEL);
    return t === bidderTeam && made < bid ? -bid : made;
  });
  return change[me] - change[1 - me] + (points[me] - points[1 - me]) / 120;
}

export function chooseCard(view, profile, random) {
  const can = playable(view.hand, view.trick, view.trump, view.options.mustBeat);
  if (can.length === 1) { if (profile.note) profile.note.doubt = null; return can[0]; }
  const now = random() < profile.slips ? careless(profile) : profile;
  return can[settle(weigh(view, now, random, can), profile, NEAR, (i) => look(view, can[i]))];
}

// In points of score: less than this is a matter of taste.
const NEAR = 0.24;
function look(view, card) {
  const { trick, trump, seat, tricks } = view;
  const c = CODE[card];
  const t = SUITS.indexOf(trump);
  const best = trick.reduce((a, p) => (a && !beats(CODE[p.card], CODE[a.card], t) ? a : p), null);
  const lacks = !trick.length && tricks.some(({ cards }) => suitNo(CODE[cards[0].card]) === suitNo(c) && cards.some((p) => team(p.seat) !== team(seat) && suitNo(CODE[p.card]) !== suitNo(c)));
  return { lead: !trick.length, high: (c % 6) / 5, rich: PTS[c] / 11, trump: suitNo(c) === t, takes: !!best && beats(c, CODE[best.card], t), mate: !!best && team(best.seat) === team(seat), lacks, late: tricks.length / 5 };
}

/** How well each of these cards does on average, in points of score. */
export function weigh(view, profile, random, can) {
  const mine = view.hand.map((card) => CODE[card]);
  const known = recall(view, profile, random);
  const trump = SUITS.indexOf(view.trump);
  const called = SUITS.map((suit) => view.calls.some((call) => call.suit === suit));
  const trick = view.trick.map(({ seat, card }) => ({ seat, c: CODE[card] }));
  const totals = can.map(() => 0);
  for (let i = 0; i < profile.tries; i++) {
    const hands = guess(view, mine, known, random);
    can.forEach((card, k) => {
      const points = playOut(hands.map((hand) => [...hand]), trick, view.seat, trump, [...view.points], called, CODE[card], view.options, random);
      totals[k] += worth(points, team(view.seat), team(view.bidder), view.bid);
    });
  }
  return totals.map((sum) => sum / profile.tries);
}

// How often each number of points is made, with the best suit as trump.
function prospects(view, profile, random) {
  const mine = view.hand.map((card) => CODE[card]);
  const known = { gone: new Set(), none: [0, 1, 2, 3].map(() => [false, false, false, false]), holds: [] };
  const tries = Math.max(10, profile.tries);
  let best = null;
  SUITS.forEach((_, suit) => {
    const own = mine.filter((c) => suitNo(c) === suit);
    if (!own.length) return;
    const pair = own.find((c) => c % 6 === 3 && own.includes(c - 1));
    const lead = pair ?? Math.max(...own);
    const made = [];
    for (let i = 0; i < tries; i++) {
      const hands = guess(view, mine, known, random);
      const points = playOut(hands, [], view.seat, suit, [0, 0], [false, false, false, false], lead, view.options, random);
      made.push(Math.floor(points[team(view.seat)] / LEVEL));
    }
    const mean = made.reduce((a, b) => a + b) / made.length;
    if (!best || mean > best.mean) best = { mean, chance: (bid) => made.filter((m) => m >= bid).length / made.length };
  });
  return best;
}

export function chooseBid(view, profile, random) {
  const { chance } = prospects(view, profile, random);
  // How sure they want to be. Taking it from the partner needs a better reason.
  const partner = view.bidder !== null && team(view.bidder) === team(view.seat);
  // Somebody who has seen the player promise too much lets them.
  const leaves = profile.knows?.tooMuch && view.bidder === 0 && team(view.seat) === 1 ? 0.14 : 0;
  const sure = 0.74 - 0.24 * profile.curaj + (partner ? 0.12 : 0) + leaves;
  let bid = 0;
  for (let value = view.bid + 1; value <= view.options.maxBid; value++) if (chance(value) >= sure) bid = value;
  // The last to speak has nobody left to outbid.
  const last = view.seat === view.dealer;
  return bid && last ? view.bid + 1 : bid;
}

// The bidder, before the rest of the cards are seen: the bold ones take the
// trump from the snow if what they hold wouldn't make a good one.
function pick(view, profile, random) {
  const best = Math.max(...SUITS.map((suit) => view.hand.filter((card) => suitOf(card) === suit).reduce((sum, card) => sum + 1 + pointsOf(card) / 11, 0)));
  if (best > 2.4 || random() > profile.curaj * 0.6) return { type: 'look' };
  return { type: 'snow', value: Math.floor(random() * view.hand.length) };
}

export function chooseMove(view, profile, random) {
  if (view.picking) return pick(view, profile, random);
  // A poor hand is worth another try, unless the partner has promised something.
  if (view.phase === 'bid' && mayDouble(view, view.hand, view.seat) && !(view.counts.length === 4 && view.bidder !== null && team(view.bidder) === team(view.seat)) && random() < 0.55 + profile.curaj * 0.4) return { type: 'double' };
  if (takesAll(view, view.hand)) return { type: 'rest' };
  if (view.counts.length !== 4) return chooseAlone(view, profile, random);
  if (view.phase === 'bid') return { type: 'bid', value: chooseBid(view, profile, random) };
  return { type: 'card', card: chooseCard(view, profile, random) };
}

