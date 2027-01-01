// Finds the locks (js/data/locks.js): ends of real rounds in which one card is
// right, and not the one that comes to mind first. Those of Cruce are the first
// sixty, then those of Șeptic and of Șaizeci și șase. Those that are there stay
// as they are, since what somebody has opened is kept by their number.
//
//     node tools/make_locks.mjs
import { writeFileSync } from 'node:fs';
import * as Cruce from '../js/games/cruce.js';
import * as Septic from '../js/games/septic.js';
import * as Sixty from '../js/games/saizecisase.js';
import { chooseMove as atCruce } from '../js/ai/cruce.js';
import { chooseMove as atSeptic } from '../js/ai/septic.js';
import { chooseMove as atSixty } from '../js/ai/saizecisase.js';
import { profile } from '../js/ai/characters.js';
import { createRandom } from '../js/random.js';
import { pointsOf, sortCards, strengthOf, suitOf } from '../js/deck.js';
import { LOCKS } from '../js/data/locks.js';
import { answer, canOpen, give, legal, outcome, right, start, STOP } from '../js/locks.js';

// wanted: how many, by how many cards each has; most: how many of each goal;
// least: points not worth asking for; ready: whether it's the end of a round.
const SETS = {
  cruce: { Rules: Cruce, chooseMove: atCruce, options: {}, wanted: { 3: 16, 4: 26, 5: 18 }, most: { all: 60, last: 20, points: 32 }, least: 14, ready: (state) => state.phase === 'play',
    // A pair would bring points of its own.
    fits: (state) => !state.hands.some((hand) => hand.some((card) => Cruce.callFor(hand, card, { trick: [], trump: state.trump, options: state.options, calls: [] }))) },
  septic: { Rules: Septic, chooseMove: atSeptic, options: { players: 4 }, wanted: { 3: 12, 4: 12 }, most: { all: 6, last: 6, points: 24 }, least: 1, ready: (state) => state.phase === 'play' && !state.stock.length, fits: () => true },
  saizecisase: { Rules: Sixty, chooseMove: atSixty, options: { players: 2 }, wanted: { 4: 6, 5: 9, 6: 9 }, most: { all: 7, last: 7, points: 24 }, least: 20, ready: (state) => state.phase === 'play' && !state.stock.length && !state.closed, fits: () => true },
};

// The first card that comes to mind: the highest when leading or when it
// takes the trick, otherwise the lowest.
function plain(state) {
  const cards = legal(state).filter((card) => card !== STOP).sort((a, b) => strengthOf(b) - strengthOf(a) || pointsOf(b) - pointsOf(a));
  if (state.game === 'septic') {
    // A seven or the same rank if there's one, and if there's nothing to cut, an ace or a ten is kept.
    if (!state.trick.length) return cards.find((card) => !Septic.worth(card) && !card.endsWith('-7')) ?? cards[0];
    return cards.find((card) => Septic.cuts(card, state.trick, 4)) ?? cards.find((card) => !Septic.worth(card)) ?? cards[0];
  }
  if (!state.trick.length) return cards.find((c) => suitOf(c) === state.trump) ?? cards[0];
  const best = Cruce.winning(state.trick, state.trump);
  if (best.seat === 2) return cards[0];
  return cards.filter((card) => Cruce.winning([...state.trick, { seat: 0, card }], state.trump).seat === 0).at(-1) ?? cards.at(-1);
}
// Up to the player's first real choice, then how many there are on the way.
function measure(lock) {
  const known = new Map();
  let state = start(lock);
  if (!canOpen(state, known)) return null;
  const steps = [];
  while (outcome(state) === null) {
    if (state.turn !== 0) { state = give(state, answer(state, known)); continue; }
    const good = right(state, known);
    const can = legal(state);
    if (can.length > 1) steps.push({ good: good.length, can: can.length, plain: good.includes(plain(state)) });
    state = give(state, good[0]);
  }
  return steps;
}

function find(game) {
  const { Rules, chooseMove, options, wanted, most, least, ready, fits: fine } = SETS[game];
  const sizes = Object.keys(wanted).map(Number);
  const found = Object.fromEntries(sizes.map((n) => [n, []]));
  const kinds = {};
  for (let seed = 1; sizes.some((n) => found[n].length < wanted[n]); seed++) {
    const random = createRandom(seed);
    let state = Rules.create(options, seed);
    const size = sizes[seed % sizes.length];
    if (found[size].length >= wanted[size]) continue;
    while (state.phase === 'bid' || (state.phase === 'play' && (state.trick.length || state.hands[0].length > size || !ready(state)))) {
      const moves = Rules.legalMoves(state, state.turn).filter((m) => !['rest', 'close'].includes(m.type));
      state = Rules.apply(state, moves.length === 1 ? moves[0] : chooseMove(Rules.view(state, state.turn), { ...profile('florea', 'usor'), tries: 8 }, random));
      if (state.claimed) break;
    }
    if (!ready(state) || state.hands.some((hand) => hand.length !== size) || !fine(state)) continue;
    const { hands, trump = null, turn } = state;
    const base = { ...(game === 'cruce' ? {} : { game }), hands: hands.map(sortCards), trump, turn };
    const goals = [{ what: 'all' }, { what: 'last' }];
    const total = hands.flat().reduce((sum, card) => sum + (Rules.worth ?? pointsOf)(card), 0) + (game === 'saizecisase' ? 70 : 0);
    for (let n = total; n > least; n--) if (canOpen(start({ ...base, goal: { what: 'points', n } }))) { if (n <= 66) goals.push({ what: 'points', n }); break; } // nobody plays 66 any further
    const good = goals.filter(({ what }) => (kinds[what] ?? 0) < most[what]).map((goal) => ({ ...base, goal })).map((lock) => ({ lock, steps: measure(lock) })).filter(({ steps }) => steps?.length && steps[0].good === 1 && steps[0].can > 1 && !steps[0].plain
      && (size === sizes[0] || steps.filter((s) => s.good < s.can).length > 1));
    if (!good.length) continue;
    // Of each kind about as many.
    const { lock, steps } = good.reduce((a, b) => ((kinds[b.lock.goal.what] ?? 0) < (kinds[a.lock.goal.what] ?? 0) ? b : a));
    kinds[lock.goal.what] = (kinds[lock.goal.what] ?? 0) + 1;
    found[size].push({ lock, hard: steps.reduce((sum, s) => sum + (s.good < s.can ? 1 + (s.plain ? 0 : 1) + s.can / 8 : 0), 0) });
  }
  console.log(game, kinds);
  return sizes.flatMap((n) => found[n].sort((a, b) => a.hard - b.hard)).map(({ lock }) => lock);
}
const all = Object.keys(SETS).flatMap((game) => ((there) => (there.length ? there : find(game)))(LOCKS.filter((lock) => (lock.game ?? 'cruce') === game)));
const line = ({ game, hands, trump, turn, goal }) => `  { ${game ? `game: '${game}', ` : ''}hands: ['${hands.map((hand) => hand.join(' ')).join("', '")}'], ${trump ? `trump: '${trump}', ` : ''}turn: ${turn}, goal: { what: '${goal.what}'${goal.n ? `, n: ${goal.n}` : ''} } },`;
writeFileSync(new URL('../js/data/locks.js', import.meta.url), `// data/locks.js
// Made by tools/make_locks.mjs, from the easiest to the hardest. What's saved
// goes by the place in the list, so new ones are only added at its end.

export const LOCKS = [
${all.map(line).join('\n')}
].map((lock) => ({ ...lock, hands: lock.hands.map((hand) => hand.split(' ')) }));
`);
console.log(all.length);
