// Finds the locks (js/data/locks.js): ends of real rounds in which one card is
// right, and not the one that comes to mind first.
//
//     node tools/make_locks.mjs
import { writeFileSync } from 'node:fs';
import * as Rules from '../js/games/cruce.js';
import { chooseMove } from '../js/ai/cruce.js';
import { profile } from '../js/ai/characters.js';
import { createRandom } from '../js/random.js';
import { pointsOf, sortCards, strengthOf, suitOf } from '../js/deck.js';
import { answer, canOpen, give, legal, outcome, right, start } from '../js/locks.js';

const WANTED = { 3: 16, 4: 26, 5: 18 };
const MOST = { all: 60, last: 20, points: 32 };

// The first card that comes to mind: the highest when leading or when it
// takes the trick, otherwise the lowest.
function plain(state) {
  const cards = [...legal(state)].sort((a, b) => strengthOf(b) - strengthOf(a) || pointsOf(b) - pointsOf(a));
  if (!state.trick.length) return cards.find((c) => suitOf(c) === state.trump) ?? cards[0];
  const best = Rules.winning(state.trick, state.trump);
  if (best.seat === 2) return cards[0];
  return cards.filter((card) => Rules.winning([...state.trick, { seat: 0, card }], state.trump).seat === 0).at(-1) ?? cards.at(-1);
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

const found = { 3: [], 4: [], 5: [] };
const kinds = {};
for (let seed = 1; Object.keys(WANTED).some((n) => found[n].length < WANTED[n]); seed++) {
  const random = createRandom(seed);
  let state = Rules.create({}, seed);
  const size = [3, 4, 5][seed % 3];
  if (found[size].length >= WANTED[size]) continue;
  while (state.phase === 'bid' || state.trick.length || state.hands[0].length > size) {
    const moves = Rules.legalMoves(state, state.turn).filter((m) => m.type !== 'rest');
    state = Rules.apply(state, moves.length === 1 ? moves[0] : chooseMove(Rules.view(state, state.turn), { ...profile('florea', 'usor'), tries: 8 }, random));
    if (state.claimed) break;
  }
  if (state.phase !== 'play') continue;
  const { hands, trump, turn } = state;
  // A pair would bring points of its own.
  if (hands.some((hand) => hand.some((card) => Rules.callFor(hand, card, { trick: [], trump, options: state.options, calls: [] })))) continue;
  const base = { hands: hands.map(sortCards), trump, turn };
  const goals = [{ what: 'all' }, { what: 'last' }];
  const total = hands.flat().reduce((sum, card) => sum + pointsOf(card), 0);
  for (let n = total; n > 14; n--) if (canOpen(start({ ...base, goal: { what: 'points', n } }))) { goals.push({ what: 'points', n }); break; }
  const fits = goals.filter(({ what }) => (kinds[what] ?? 0) < MOST[what]).map((goal) => ({ ...base, goal })).map((lock) => ({ lock, steps: measure(lock) })).filter(({ steps }) => steps?.length && steps[0].good === 1 && steps[0].can > 1 && !steps[0].plain
    && (size === 3 || steps.filter((s) => s.good < s.can).length > 1));
  if (!fits.length) continue;
  // Of each kind about as many.
  const { lock, steps } = fits.reduce((a, b) => ((kinds[b.lock.goal.what] ?? 0) < (kinds[a.lock.goal.what] ?? 0) ? b : a));
  kinds[lock.goal.what] = (kinds[lock.goal.what] ?? 0) + 1;
  found[size].push({ lock, hard: steps.reduce((sum, s) => sum + (s.good < s.can ? 1 + (s.plain ? 0 : 1) + s.can / 8 : 0), 0) });
}
const all = [3, 4, 5].flatMap((n) => found[n].sort((a, b) => a.hard - b.hard)).map(({ lock }) => lock);
const line = ({ hands, trump, turn, goal }) => `  { hands: ['${hands.map((hand) => hand.join(' ')).join("', '")}'], trump: '${trump}', turn: ${turn}, goal: { what: '${goal.what}'${goal.n ? `, n: ${goal.n}` : ''} } },`;
writeFileSync(new URL('../js/data/locks.js', import.meta.url), `// data/locks.js
// Made by tools/make_locks.mjs, from the easiest to the hardest. What's saved
// goes by the place in the list, so new ones are only added at its end.

export const LOCKS = [
${all.map(line).join('\n')}
].map((lock) => ({ ...lock, hands: lock.hands.map((hand) => hand.split(' ')) }));
`);
console.log(all.length, kinds);
