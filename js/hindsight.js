// hindsight.js
// Where a round went wrong, for the games of tricks. The round is dealt and
// played again up to each choice of the player's, and Hans weighs what else
// could have been done, going only by what could be seen from that seat then.
// Then the round is played on with the cards everybody really had. He speaks
// only if his choice does better both ways, so never when it'd come out the same.

import * as Cruce from './games/cruce.js';
import * as Septic from './games/septic.js';
import * as Sase from './games/saizecisase.js';
import { chooseMove as atCruce, weigh } from './ai/cruce.js';
import { weighAlone } from './ai/cruce-singur.js';
import { chances, chooseMove as atSeptic } from './ai/septic.js';
import { chooseMove as atSase, weighCards } from './ai/saizecisase.js';
import { profile } from './ai/characters.js';
import { createRandom, mixSeed } from './random.js';
import { pointsOf, rankOf } from './deck.js';

const hans = profile('hans', 'greu');
const AGAIN = 4; // times more he weighs it, before he's sure enough to say it
const REPLAYS = 16; // with the real cards, each way
/** This round once more, from before anything was played in it. */
export const again = (Rules, state) => Rules.cut({ ...state, winner: null, score: state.score.map((s, i) => s - state.summary.change[i]) }, state.cut);
// card: null for not going on. At Șeptic only the rank counts.
const isSame = (game, move, card) => (!card || !move.card ? !card && !move.card : game === 'septic' ? rankOf(move.card) === rankOf(card) : move.card === card);
const cardsOf = (can) => can.map((card) => ({ type: 'card', card }));

// choices(state): every choice the player made, [{ at, card, view, state }], at
// being the trick and card null for not going on. weigh(choice, random): { moves,
// worth }, how well each did on average. enough: what's worth saying.
const GAMES = {
  cruce: {
    Rules: Cruce, chooseMove: atCruce, enough: 0.6,
    choices(state) {
      const { claimed, tricks, dealer, bids } = state;
      const players = state.hands.length;
      const out = [];
      let now = again(Cruce, state);
      for (let i = 1; i <= players; i++) now = Cruce.apply(now, { type: 'bid', value: bids[(dealer + i) % players] });
      if (now.picking) now = Cruce.apply(now, state.snow === 'look' ? { type: 'look' } : { type: 'snow', value: now.hands[now.turn].indexOf(state.snow.card) - now.seen });
      // What's laid down all at once was nobody's choice any more.
      tricks.slice(0, tricks.length - (claimed?.cards.length ?? 0)).forEach(({ cards }, at) => cards.forEach(({ seat, card }) => {
        if (seat === 0) { const view = Cruce.view(now, 0); out.push({ at, card, view, state: now, can: Cruce.playable(view.hand, view.trick, view.trump, view.options.mustBeat, Cruce.strict(view)) }); }
        now = Cruce.apply(now, { type: 'card', card });
      }));
      return out;
    },
    // In points on the board.
    weigh: ({ view, can }, random) => ({ moves: cardsOf(can), worth: (view.counts.length === 4 ? weigh : weighAlone)(view, hans, random, can) }),
  },
  septic: {
    Rules: Septic, chooseMove: atSeptic, enough: 0.18,
    choices(state) {
      const out = [];
      let now = again(Septic, state);
      state.tricks.forEach(({ cards }, at) => {
        const note = (card) => { if (now.turn === 0) out.push({ at, card, view: Septic.view(now, 0), state: now }); };
        cards.forEach(({ card }) => { note(card); now = Septic.apply(now, { type: 'card', card }); });
        if (now.trick.length) { note(null); now = Septic.apply(now, { type: 'stop' }); }
      });
      return out;
    },
    // In chances to take the round.
    weigh: ({ view }, random) => chances(view, hans, random),
  },
  saizecisase: {
    Rules: Sase, chooseMove: atSase, enough: 0.5,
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
          if (seat === 0) { const view = Sase.view(now, 0); out.push({ at, card, view, state: now, can: Sase.playable(view.hand, view.trick, view.trump, Sase.strict(view)) }); }
          now = Sase.apply(now, { type: 'card', card });
        });
      });
      return out;
    },
    // In points on the board.
    weigh: ({ view, can }, random) => ({ moves: cardsOf(can), worth: weighCards(view, hans, random, can) }),
  },
};

export const choices = (state) => (state.summary && GAMES[state.game]?.choices(state)) || [];

const breath = () => new Promise((done) => { setTimeout(done, 0); });

// What a finished round brought the player, and in all, against the others.
function brought({ game, summary: { change } }, { Rules }, players) {
  const mine = Rules.teamOf(0, players);
  if (game === 'septic') { const own = change[mine] ? 1 : change.some(Boolean) ? 0 : 0.5; return { own, all: own }; }
  const rest = change.filter((_, i) => i !== mine);
  return { own: change[mine], all: change[mine] - rest.reduce((a, b) => a + b) / rest.length };
}
/** The same choice with the cards everybody really had, played on many times
 *  both ways: { gain, own }, own being how much of it the player would have
 *  taken, the rest being what the others wouldn't. Null if it's no better, or
 *  if mostly it wouldn't have beaten what the round did bring. */
async function really(done, { card, state }, move) {
  const kind = GAMES[done.game];
  const { Rules, chooseMove, enough } = kind;
  const players = state.hands.length;
  const plays = profile('ileana', 'mediu');
  const toEnd = (now, random) => {
    while (now.phase === 'play') now = Rules.apply(now, chooseMove(Rules.view(now, now.turn), plays, random));
    return brought(now, kind, players);
  };
  const was = brought(done, kind, players).all;
  let [gain, own, over] = [0, 0, 0];
  for (let i = 0; i < REPLAYS; i++) {
    await breath();
    // The same luck both ways, so only the choice differs.
    const [then, instead] = [card ? { type: 'card', card } : { type: 'stop' }, move].map((one) => toEnd(Rules.apply(state, one), createRandom(mixSeed(done.seed, i + 901))));
    gain += (instead.all - then.all) / REPLAYS;
    own += (instead.own - then.own) / REPLAYS;
    if (instead.all > was) over++;
    if (i === REPLAYS / 2 - 1 && (gain <= 0 || !over)) return null; // clear enough
  }
  return gain >= enough && over * 2 > REPLAYS ? { gain, own } : null;
}

/** The choice that cost the most: { at, card, instead, loss, whose, view } or
 *  null; no card means not going on. whose: 'mine' if the points would have
 *  been the player's, 'theirs' if the others would have had fewer, or 'both'.
 *  Takes breaths, so the page isn't held up. */
export async function turningPoint(state) {
  const kind = GAMES[state.game];
  const maybe = [];
  for (const [i, choice] of choices(state).entries()) {
    if (choice.can?.length < 2) continue;
    await breath();
    const { moves, worth } = kind.weigh(choice, createRandom(mixSeed(state.seed, i + 501)));
    if (moves.length < 2) continue;
    // Two cards may be as good as one, like two eights at Șeptic.
    const mine = worth[moves.findIndex((move) => isSame(state.game, move, choice.card))];
    const best = Math.max(...worth);
    if (best - mine >= kind.enough) maybe.push({ i, choice, loss: best - mine, move: moves[worth.indexOf(best)] });
  }
  let worst = null;
  for (const { i, choice, loss, move } of maybe.sort((a, b) => b.loss - a.loss)) {
    if (loss <= (worst?.loss ?? 0)) break;
    const real = await really(state, choice, move);
    if (!real) continue;
    // Once more from what could be seen, since the best of many is partly luck.
    let sure = 0;
    for (let k = 0; k < AGAIN; k++) {
      await breath();
      const { moves, worth } = kind.weigh(choice, createRandom(mixSeed(state.seed, i * AGAIN + k + 1501)));
      sure += (worth[moves.findIndex((one) => isSame(state.game, one, move.card))] - worth[moves.findIndex((one) => isSame(state.game, one, choice.card))]) / AGAIN;
    }
    if (sure < kind.enough) continue;
    // The smaller of the two, so he never promises more than there was.
    const cost = Math.min(sure, real.gain);
    const share = real.own / real.gain;
    if (cost > (worst?.loss ?? 0)) worst = { at: choice.at, card: choice.card, instead: move.card ?? null, loss: cost, whose: share > 0.75 ? 'mine' : share < 0.25 ? 'theirs' : 'both', view: choice.view };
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
