// hindsight.js
// Where a round went wrong, for the games of tricks. The round is dealt and
// played again up to each choice of the player's, and Hans weighs what else
// could have been done, going only by what could be seen from that seat then.

import * as Cruce from './games/cruce.js';
import * as Septic from './games/septic.js';
import * as Sase from './games/saizecisase.js';
import { weigh } from './ai/cruce.js';
import { weighAlone } from './ai/cruce-singur.js';
import { chances } from './ai/septic.js';
import { weighCards } from './ai/saizecisase.js';
import { profile } from './ai/characters.js';
import { createRandom, mixSeed } from './random.js';
import { pointsOf, rankOf } from './deck.js';

const hans = profile('hans', 'greu');
/** This round once more, from before anything was played in it. */
export const again = (Rules, state) => Rules.cut({ ...state, winner: null, score: state.score.map((s, i) => s - state.summary.change[i]) }, state.cut);
// The best of these, if it's better than what was done by enough to be worth saying.
function compare(moves, worth, mine, enough) {
  const best = Math.max(...worth);
  const loss = best - worth[mine];
  return loss >= enough ? { move: moves[worth.indexOf(best)], loss } : null;
}
const byCard = (weighing, enough) => ({ card, view, can }, random) => (can.length < 2 ? null
  : compare(can.map((c) => ({ type: 'card', card: c })), weighing(view, random, can), can.indexOf(card), enough));

// choices(state): every choice the player made, [{ at, card, view }], at being
// the trick and card null for not going on. better(choice, random): { move, loss }.
const GAMES = {
  cruce: {
    choices(state) {
      const { claimed, tricks, dealer, bids } = state;
      const players = state.hands.length;
      const out = [];
      let now = again(Cruce, state);
      for (let i = 1; i <= players; i++) now = Cruce.apply(now, { type: 'bid', value: bids[(dealer + i) % players] });
      if (now.picking) now = Cruce.apply(now, state.snow === 'look' ? { type: 'look' } : { type: 'snow', value: now.hands[now.turn].indexOf(state.snow.card) - now.seen });
      // What's laid down all at once was nobody's choice any more.
      tricks.slice(0, tricks.length - (claimed?.cards.length ?? 0)).forEach(({ cards }, at) => cards.forEach(({ seat, card }) => {
        if (seat === 0) { const view = Cruce.view(now, 0); out.push({ at, card, view, can: Cruce.playable(view.hand, view.trick, view.trump, view.options.mustBeat, Cruce.strict(view)) }); }
        now = Cruce.apply(now, { type: 'card', card });
      }));
      return out;
    },
    // In points on the board.
    better: byCard((view, random, can) => (view.counts.length === 4 ? weigh : weighAlone)(view, hans, random, can), 0.6),
  },
  septic: {
    choices(state) {
      const out = [];
      let now = again(Septic, state);
      state.tricks.forEach(({ cards }, at) => {
        const note = (card) => { if (now.turn === 0) out.push({ at, card, view: Septic.view(now, 0) }); };
        cards.forEach(({ card }) => { note(card); now = Septic.apply(now, { type: 'card', card }); });
        if (now.trick.length) { note(null); now = Septic.apply(now, { type: 'stop' }); }
      });
      return out;
    },
    // In chances to take the round.
    better({ card, view }, random) {
      const { moves, worth, same } = chances(view, hans, random);
      return moves.length < 2 ? null : compare(moves, worth, moves.findIndex((m) => same(m, card ? { type: 'card', card } : { type: 'stop' })), 0.18);
    },
  },
  saizecisase: {
    choices(state) {
      const { swapped, closed, tricks, trick } = state;
      // Rounds from before it was written down when that happened.
      if ([swapped, closed].some((one) => one && one.at === undefined)) return [];
      const out = [];
      let now = again(Sase, state);
      [...tricks, ...(trick.length ? [{ cards: trick }] : [])].forEach(({ cards }, at) => {
        if (swapped?.at === at) now = Sase.apply(now, { type: 'swap' });
        if (closed?.at === at) now = Sase.apply(now, { type: 'close' });
        cards.forEach(({ seat, card }) => {
          if (seat === 0) { const view = Sase.view(now, 0); out.push({ at, card, view, can: Sase.playable(view.hand, view.trick, view.trump, Sase.strict(view)) }); }
          now = Sase.apply(now, { type: 'card', card });
        });
      });
      return out;
    },
    // In points on the board.
    better: byCard((view, random, can) => weighCards(view, hans, random, can), 0.5),
  },
};

export const choices = (state) => (state.summary && GAMES[state.game]?.choices(state)) || [];

/** The choice that cost the most: { at, card, instead, loss, view } or null;
 *  no card means not going on. Takes breaths, so the page isn't held up. */
export async function turningPoint(state) {
  let worst = null;
  for (const [i, choice] of choices(state).entries()) {
    await new Promise((done) => { setTimeout(done, 0); });
    const found = GAMES[state.game].better(choice, createRandom(mixSeed(state.seed, i + 501)));
    if (found && found.loss > (worst?.loss ?? 0)) worst = { at: choice.at, card: choice.card, instead: found.move.card ?? null, loss: found.loss, view: choice.view };
  }
  return worst;
}

export const SLIPS = {
  cruce: ['incepi', 'nu_iei', 'iei', 'greu', 'mic'],
  saizecisase: ['incepi', 'nu_iei', 'iei', 'greu', 'mic'],
  septic: ['incepi', 'lasa', 'tine', 'tai', 'nu_tai', 'septar', 'dai', 'pastrezi', 'alta'],
};
function slipAtSeptic({ card, instead, view: { trick, options: { players } } }) {
  if (!card) return 'lasa';
  if (!instead) return 'tine';
  if (!trick.length) return 'incepi';
  const [did, better] = [card, instead].map((c) => ({ cuts: Septic.cuts(c, trick, players), seven: rankOf(c) === '7', worth: Septic.worth(c) }));
  if (did.cuts !== better.cuts) return did.cuts ? 'tai' : 'nu_tai';
  if (did.seven && !better.seven) return 'septar';
  return did.worth > better.worth ? 'dai' : did.worth < better.worth ? 'pastrezi' : 'alta';
}
/** What sort of a mistake it was. */
export function slipOf(found, game = 'cruce') {
  if (game === 'septic') return slipAtSeptic(found);
  const { card, instead, view: { trick, trump } } = found;
  if (!trick.length) return 'incepi';
  const { winning } = game === 'cruce' ? Cruce : Sase;
  const takes = (c) => winning([...trick, { seat: 0, card: c }], trump).seat === 0;
  if (takes(card) !== takes(instead)) return takes(card) ? 'iei' : 'nu_iei';
  return pointsOf(card) > pointsOf(instead) ? 'greu' : 'mic';
}
