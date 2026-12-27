// hindsight.js
// Where a round of Cruce went wrong. The round is dealt and played again up to
// each card of the player's, and Hans weighs what else could have been given,
// going only by what could be seen from that seat at the time.

import * as Rules from './games/cruce.js';
import { weigh } from './ai/cruce.js';
import { weighAlone } from './ai/cruce-singur.js';
import { profile } from './ai/characters.js';
import { createRandom, mixSeed } from './random.js';

const ENOUGH = 0.6; // points of score on average, for it to be worth saying

/** Every card the player chose: [{ at, card, view }], at being the trick. */
export function choices(state) {
  const { summary, claimed, tricks, dealer, bids } = state;
  if (state.game !== 'cruce' || !summary) return [];
  const players = state.hands.length;
  const out = [];
  let now = Rules.cut({ ...state, winner: null, score: state.score.map((s, i) => s - summary.change[i]) }, state.cut);
  for (let i = 1; i <= players; i++) now = Rules.apply(now, { type: 'bid', value: bids[(dealer + i) % players] });
  // What's laid down all at once was nobody's choice any more.
  tricks.slice(0, tricks.length - (claimed?.cards.length ?? 0)).forEach(({ cards }, at) => cards.forEach(({ seat, card }) => {
    if (seat === 0) out.push({ at, card, view: Rules.view(now, 0) });
    now = Rules.apply(now, { type: 'card', card });
  }));
  return out;
}

/** What Hans would have given instead: { card, loss }, or null if it hardly mattered. */
export function better({ card, view }, seed) {
  const can = Rules.playable(view.hand, view.trick, view.trump, view.options.mustBeat, Rules.strict(view));
  if (can.length < 2) return null;
  const random = createRandom(mixSeed(seed, view.tricks.length + 501));
  const worth = (view.counts.length === 4 ? weigh : weighAlone)(view, profile('hans', 'greu'), random, can);
  const best = Math.max(...worth);
  const loss = best - worth[can.indexOf(card)];
  return loss >= ENOUGH ? { card: can[worth.indexOf(best)], loss } : null;
}

/** The choice that cost the most: { at, card, instead, loss } or null. Takes
 *  breaths in between, so the page isn't held up. */
export async function turningPoint(state) {
  let worst = null;
  for (const choice of choices(state)) {
    await new Promise((done) => { setTimeout(done, 0); });
    const found = better(choice, state.seed);
    if (found && found.loss > (worst?.loss ?? 0)) worst = { at: choice.at, card: choice.card, instead: found.card, loss: found.loss };
  }
  return worst;
}
