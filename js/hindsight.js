// hindsight.js
// Where a round went wrong, for the games of tricks. The round is dealt and
// played again up to each choice of the player's, and Hans weighs what else
// could have been done, going only by what could be seen from that seat then.
// Then the round is played on with the cards everybody really had. He speaks
// only if his choice does better both ways, so never when it'd come out the same.

import cruce from './hindsight/cruce.js';
import septic from './hindsight/septic.js';
import saizecisase from './hindsight/saizecisase.js';
import { profile } from './ai/characters.js';
import { createRandom, mixSeed } from './random.js';

export { again } from './hindsight/common.js';

const AGAIN = 4; // times more he weighs it, before he's sure enough to say it
const REPLAYS = 16; // with the real cards, each way

// Each of them has:
// choices(state): every choice the player made, [{ at, card, view, state }], at
// being the trick and card null for not going on. weigh(choice, random): { moves,
// worth }, how well each did on average. enough: what's worth saying. slips:
// the sorts of mistakes, and slipOf(found): which one it was. Where it isn't
// the card itself that counts, same(a, b), and where it isn't the points on the
// board, brought(change, mine).
const GAMES = { cruce, septic, saizecisase };
const isSame = (kind, move, card) => (!card || !move.card ? !card && !move.card : kind.same ? kind.same(move.card, card) : move.card === card);

export const choices = (state) => (state.summary && GAMES[state.game]?.choices(state)) || [];

const breath = () => new Promise((done) => { setTimeout(done, 0); });

// What a finished round brought the player, and in all, against the others.
function brought({ summary: { change } }, { Rules, brought: own }, players) {
  const mine = Rules.teamOf(0, players);
  if (own) return own(change, mine);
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
    const mine = worth[moves.findIndex((move) => isSame(kind, move, choice.card))];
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
      sure += (worth[moves.findIndex((one) => isSame(kind, one, move.card))] - worth[moves.findIndex((one) => isSame(kind, one, choice.card))]) / AGAIN;
    }
    if (sure < kind.enough) continue;
    // The smaller of the two, so he never promises more than there was.
    const cost = Math.min(sure, real.gain);
    const share = real.own / real.gain;
    if (cost > (worst?.loss ?? 0)) worst = { at: choice.at, card: choice.card, instead: move.card ?? null, loss: cost, whose: share > 0.75 ? 'mine' : share < 0.25 ? 'theirs' : 'both', view: choice.view };
  }
  return worst;
}

export const SLIPS = Object.fromEntries(Object.entries(GAMES).map(([game, { slips }]) => [game, slips]));
/** What sort of a mistake it was. */
export const slipOf = (found, game = 'cruce') => GAMES[game].slipOf(found);
