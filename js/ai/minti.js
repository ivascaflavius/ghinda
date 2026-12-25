// ai/minti.js
// How the others lie, and how they smell a lie. They only receive view():
// what's been turned over, what they drew themselves, and how each player has
// behaved so far.

import { RANKS, rankOf } from '../deck.js';
import { WORTH } from '../games/minti.js';

// How often people say a rank when they do have it, and when they don't.
const HONEST = { as: 0.95, 10: 0.93, 4: 0.86, 3: 0.74, 2: 0.55, 9: 0.3, 8: 0.3, 7: 0.3 };
const LIE = { as: 0.2, 10: 0.17, 4: 0.12, 3: 0.09, 2: 0.04, 9: 0.01, 8: 0.01, 7: 0.01 };

const countOf = (cards, rank) => cards.filter((card) => rankOf(card) === rank).length;

// The chance that a claim is true.
export function trust(view, profile) {
  const { claimer, claim, known, log } = view;
  const left = 4 - countOf(known, claim);
  if (left <= 0) return 0;
  const chance = left / (32 - known.length);
  const before = log.filter((e) => e.seat === claimer);
  const caught = before.filter((e) => e.lied).length;
  const true_ = before.filter((e) => e.card && !e.lied).length;
  // Whoever keeps drawing aces is lucky, or something else.
  const greed = before.length ? before.reduce((sum, e) => sum + WORTH[e.rank], WORTH[claim]) / (before.length + 1) / 3.6 : 1;
  const doubt = ((caught + 1) / (true_ + 1)) ** 0.8 * Math.max(0.5, greed) ** (1 + profile.memorie);
  const yes = chance * HONEST[claim];
  return yes / (yes + (1 - chance) * LIE[claim] * (1 + (doubt - 1) * profile.memorie));
}

function answer(view, profile, random) {
  const { claim, claimer, purse, seat } = view;
  const worth = WORTH[claim];
  const p = trust(view, profile);
  if (p === 0) return { type: 'accuse' };
  const win = Math.min(worth, purse[claimer]);
  const lose = Math.min(worth * 2, purse[seat]);
  // Calling a lie is a risk not worth taking for a coin toss.
  const gain = (1 - p) * win - p * lose - worth * 0.17;
  const nerve = (profile.curaj - 0.5) * 0.9 + (random() - 0.5) * (1.4 + profile.slips * 8);
  return { type: gain + nerve > 0 ? 'accuse' : 'believe' };
}

function say(view, profile, random) {
  const { turned, log, seat, hand, purse } = view;
  const truth = rankOf(hand[0]);
  // How suspicious the others have been lately.
  const lately = log.slice(-10);
  const wary = (lately.filter((e) => e.by !== null).length + 1.6) / (lately.length + 4);
  const mine = log.filter((e) => e.seat === seat);
  const caught = mine.filter((e) => e.lied).length;
  const options = RANKS.map((rank) => {
    const worth = WORTH[rank];
    const gone = countOf(turned, rank);
    const lastSame = mine.at(-1)?.rank === rank ? 0.14 : 0;
    const accused = gone >= 4 ? 1 : Math.min(0.95, wary * (0.12 + worth * 0.19) + gone * 0.1 + caught * 0.05 + lastSame);
    const value = rank === truth ? (1 - accused) * worth + accused * worth * 2 : (1 - 2 * accused) * Math.min(worth, purse[seat]) - (0.9 - profile.bluf * 1.2);
    return { rank, value };
  });
  const heat = 0.55 + profile.slips * 4;
  const weights = options.map(({ value }) => Math.exp(value / heat));
  let pick = random() * weights.reduce((a, b) => a + b);
  return { type: 'claim', rank: options.find((_, i) => { pick -= weights[i]; return pick <= 0; })?.rank ?? truth };
}

export const chooseMove = (view, profile, random) => (view.claim === null ? say : answer)(view, profile, random);
