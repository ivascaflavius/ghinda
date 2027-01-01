// ui/told.js
// A game or a round told again: on the slate, trick by trick, and by Hans.

import { T } from '../text.js';
import { KINDS } from '../kinds.js';
import { button, cardFace, h, minus, part, signed } from '../dom.js';
import { portrait } from '../speech.js';
import { retell } from '../review.js';
import { createSlate } from './slate.js';
import { sumUp } from '../hans.js';
import { pointsOf } from '../deck.js';
import { app } from '../app.js';
import { open } from '../view.js';
import { roundKey, think } from '../flow/thinking.js';
import { shortName } from './parts.js';

// How the game went, and how a round did, on a slate.
const standing = (names, row) => names.map((name, i) => `${name} ${minus(row[i])}`).join(', ');
export function pathSlate(path) {
  const { points, names, game: id, target, turn, tale, team, fresh } = path;
  path.fresh = false; // not drawn anew each time something else on the paper changes
  return part('gone', createSlate({
    title: T.path.title, points, names, fresh, marked: true, told: (i) => `${T.path.step(id, i)}: ${standing(names, points[i])}`,
    goal: target && !KINDS[id].staked ? { value: target, label: T.path.target(target) } : null,
  }), tale && h('p', { class: 'soft' }, 'back' in tale ? T.path.back(T.path.step(id, tale.back), tale.value, team) : T.path.fell(T.path.step(id, tale.fell), tale.by, team)),
  turn && h('p', { class: 'soft' }, T.path.turn(T.path.step(id, turn))));
}
export function roundSlate(state, tricks) {
  const names = app.play.sides.map(shortName);
  const points = [state.points.map(() => 0), ...tricks.map((trick) => trick.points)];
  const goal = KINDS[state.game].goalOf?.(state) ?? null;
  return createSlate({ title: T.path.round, points, names, goal, fresh: app.dialog !== app.shown, told: (i) => `${T.path.trick(i)}: ${standing(names, points[i])}` });
}

export const tricksOf = (state, players) => { const { Rules } = KINDS[state.game]; return retell(state, { ...Rules, worth: Rules.worth ?? pointsOf }, players); };
// Every trick of a finished round, and who took it.
export function toldAgain(state) {
  const { length } = app.game.people;
  return h('ol', { class: 'retold' }, tricksOf(state, length).map(({ cards, winner, worth, bonus, calls, points }, i) => {
    const top = winner === null ? null : app.play.kind.best(cards, state.trump, length);
    return h('li', { class: app.thought.key === roundKey(state) && app.thought.found?.at === i ? 'broke' : '' },
      h('p', {}, h('b', {}, `${i + 1}. ${winner === null ? T.review.ended : T.review.took(app.play.names[winner], winner === 0)}`), h('span', {}, winner !== null && `+${worth}`), h('small', {}, points.join(' – '))),
      part('lately signs', cards.map(({ seat: at, card }) => h('figure', { class: card === top ? 'best' : '' }, part('card', cardFace(card)), h('figcaption', {}, shortName(app.play.names[at]))))),
      app.thought.key === roundKey(state) && app.thought.found?.at === i && part('instead', app.thought.found.instead && part('card', cardFace(app.thought.found.instead)), h('p', {}, h('b', {}, T.review.here), T.review.instead(app.thought.found.instead))),
      calls.map((call) => h('p', { class: 'called' }, `${app.play.names[call.seat]}: ${T.table.call(call.points, call.suit)}`)),
      bonus > 0 && h('p', { class: 'called' }, T.review.last(bonus)));
  }));
}
export const hansQuote = (face, ...said) => part('quote', h('img', { src: portrait('hans', face), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people.hans.name), said));
// What he makes of the whole game, in a few words. The rest is a tap away.
export function hansAtEnd() {
  const { game: id, won, hans: { rounds, lies, names, waits } } = app.ending;
  const says = T.hans;
  if (!lies && !rounds.length && !waits) return null;
  let text = says.looking;
  let face = 'normal';
  let more = false;
  if (lies) {
    text = says.lies(lies, names);
    if (lies.impossible) face = 'banuitor';
    more = lies.list.length > 0;
  } else if (!waits) {
    const { rounds: n, clean, worst } = sumUp(rounds);
    face = worst ? 'banuitor' : 'vesel';
    text = !worst ? says.clean(won) : [n > 1 && says.rounds(n, clean, id), KINDS[id].lookBack ? says.worst21(says.at21(worst), worst.deal) : says.worst(worst, n === 1)].filter(Boolean).join(' ');
    more = !!worst;
  }
  const { sat } = app.ending;
  if (sat && !waits) text = `${says.sat[sat.role][sat.n]} ${text}`;
  return part('hans-says', hansQuote(face, h('span', { role: 'status' }, text)), more && button(signed('carti', says.more[id]), () => open('hans'), 'plaque small'));
}
export function hansSays(state) {
  if (!think(state)) return null;
  const { found, done } = app.thought;
  return h('div', { class: 'quote', role: 'status' }, h('img', { src: portrait('hans', found ? 'banuitor' : done ? 'vesel' : 'normal'), alt: '', width: 300, height: 300 }),
    h('p', {}, h('b', {}, T.people.hans.name), h('span', {}, !done ? T.review.thinking : found ? `${T.review.at(found.at + 1)} ${T.review.instead(found.instead)} ${T.review.why(found.loss, state.game, found.whose)}` : T.review.fine)));
}

// After a round that went the wrong way: the trick that did the most harm.
export function costly(state) {
  const [us, ...others] = state.summary.change;
  if (!KINDS[state.game].costly || us >= Math.max(...others)) return null;
  const sum = ({ cards }) => cards.reduce((n, { card }) => n + pointsOf(card), 0);
  const lost = state.tricks.filter(({ winner }) => KINDS[state.game].Rules.teamOf(winner, app.game.people.length) !== 0);
  const worst = lost.reduce((a, b) => (!a || sum(b) > sum(a) ? b : a), null);
  if (!worst || sum(worst) < 10) return null;
  return part('costly', h('p', {}, T.round.costly(sum(worst))), part('samples signs', worst.cards.map(({ card }) => part('card', cardFace(card)))));
}
