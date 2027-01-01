// dialogs/round.js
// A round that is over, or the trick before.

import { T } from '../text.js';
import { KINDS } from '../kinds.js';
import { LESSONS } from '../lesson.js';
import { button, cardFace, h, minus, part, signed, suitImage } from '../dom.js';
import { portrait } from '../speech.js';
import { LEAST } from '../path.js';
import { retell } from '../review.js';
import { pointsOf } from '../deck.js';
import { app } from '../app.js';
import { closeAll, over } from '../view.js';
import { afterLesson } from './lessons.js';
import { finish } from '../flow/finish.js';
import { backToGame, tryAgain } from '../flow/starts.js';
import { inTongue, isWide, shortName, signOf } from '../ui/parts.js';
import { costly, hansSays, roundSlate, toldAgain } from '../ui/told.js';

export default {
  round: () => {
    const { state } = app.game;
    const { title, intro, rows, change, note } = app.play.kind.summary(state, app.play.names);
    const sign = (n) => (n > 0 ? `+${n}` : minus(n));
    const line = (label, values, cls) => h('tr', { class: cls }, h('th', { scope: 'row' }, label), values.map((v) => h('td', {}, String(v))));
    const last = state.winner !== null;
    const whole = !app.game.lesson || LESSONS[app.game.lesson].whole; // most lessons begin halfway
    return {
      title,
      body: [
        app.mood?.line && part('quote', h('img', { src: portrait(app.mood.id, app.mood.face), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[app.mood.id].name), inTongue(app.mood.id, app.mood.line))),
        intro && h('p', {}, intro),
        h('table', {},
          h('thead', {}, h('tr', {}, h('td', {}), app.play.sides.map((name) => h('th', { scope: 'col' }, name)))),
          h('tbody', {},
            rows.filter(Boolean).map(([label, values]) => line(label, values)),
            line(T.round.score, change.map(sign), 'strong'),
            line(T.round.after, state.score.map(minus), 'chalk'))),
        isWide() && whole && h('aside', { class: 'beside' }, h('h3', {}, T.review.title), toldAgain(state)),
        costly(state),
        h('p', { class: 'soft' }, note),
        whole && button(signed('carti', T.review.title), () => over('review'), 'plaque'),
        // Another go at it, with the same cards.
        !app.game.lesson && !app.game.trial && change[0] < Math.max(...change) && button([signOf('maini/iau'), h('span', {}, T.round.again)], tryAgain, 'plaque'),
        app.game.trial && h('p', { class: 'soft' }, T.round.trial),
      ],
      end: app.game.lesson ? afterLesson() : app.game.trial ? [button(signed('again', T.round.again), tryAgain, 'plaque'), button(signed('play', T.round.back), backToGame, 'red')] : [button(signed('next', last ? T.round.end : T.round.next), () => { if (last) finish(); else { closeAll(); app.play.nextDeal(); } }, 'red')],
    };
  },
  // Only from the result, so it tells nothing to whoever is still playing.
  review: () => {
    const { state, people } = app.game;
    const { Rules } = app.play.kind;
    const tricks = retell(state, { ...Rules, worth: Rules.worth ?? pointsOf }, people.length);
    return {
      title: T.review.title,
      body: [
        hansSays(state),
        h('p', { class: 'soft' }, T.review[state.game] ?? T.review.note),
        tricks.length + 1 >= LEAST && roundSlate(state, tricks),
        h('p', { class: 'about-round' }, h('span', {}, state.trump && [`${T.table.trump}:`, suitImage(state.trump), T.suits[state.trump]]), h('span', {}, app.play.sides.map(shortName).join(' – '))),
        toldAgain(state),
      ],
    };
  },
  last: () => {
    const { state } = app.game;
    const { cards, winner } = state.tricks.at(-1);
    const best = app.play.kind.best(cards, state.trump, app.game.people.length);
    return {
      title: T.table.last,
      body: [
        part('lately signs', cards.map(({ seat: at, card }) => h('figure', { class: card === best ? 'best' : '' }, part('card', cardFace(card)), h('figcaption', {}, app.play.names[at])))),
        h('p', {}, T.table.tookLast(app.play.names[winner], winner === 0)),
      ],
    };
  },
  // The whole game once more, from the end screen.
  hans: () => {
    const { game: id, hans: { rounds, lies, names } } = app.ending;
    const says = T.hans;
    const cards = (list) => part('lately signs', list.map(([card, label]) => h('figure', {}, part('card', cardFace(card)), h('figcaption', {}, label))));
    return {
      title: says.title,
      body: [
        h('p', { class: 'soft' }, says.note[id]),
        h('ol', { class: 'retold' }, lies ? lies.list.map((one) => {
          const { who, text } = says.claim(one, names);
          return h('li', { class: one.impossible ? 'broke' : '' }, h('p', {}, h('b', {}, who)), part('instead', part('card', cardFace(one.card)), h('p', {}, text)));
        }) : rounds.map(({ deal, at, card, instead, loss, whose, ...one }) => h('li', {},
          h('p', {}, h('b', {}, says.round(deal + 1, id)), loss > 0 && at !== undefined && h('span', {}, says.trick(at + 1))),
          !loss ? h('p', {}, says.fine) : KINDS[id].lookBack ? h('p', {}, ((text) => text[0].toUpperCase() + text.slice(1))(says.at21(one)))
            : [card ? cards([[card, says.gave]]) : h('p', {}, says.left), part('instead', instead && part('card', cardFace(instead)), h('p', {}, `${T.review.instead(instead)} ${T.review.why(loss, id, whose)}`))]))),
      ],
    };
  },
};
