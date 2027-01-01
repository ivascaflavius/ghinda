// dialogs/lessons.js
// Lessons, tips and the list of locks.

import { T } from '../text.js';
import { saveSettings } from '../settings.js';
import { button, cardFace, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import { LOCKS } from '../data/locks.js';
import { gameOf, LOCK_GAMES, numberOf, placesOf } from '../lockset.js';
import { app } from '../app.js';
import { open, tabs } from '../view.js';
import { leaveTable, startLesson } from '../flow/starts.js';
import { pictured } from '../ui/parts.js';
import { openLock } from '../screens/locks.js';

export const afterLesson = () => [button(signed('again', T.lesson.again), () => startLesson(app.game.lesson), 'plaque'), button(signed('play', T.lesson.play), () => { saveSettings({ partner: 'vasile' }); leaveTable('setup'); }, 'red')];

export default {
  // Before sitting down with badea Vasile.
  lesson: () => ({
    title: T.lesson.title,
    body: [
      part('quote', h('img', { src: portrait('vasile', 'vesel'), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people.vasile.name), h('span', {}, T.lesson.of[app.learning].hello))),
      part('samples signs', T.lesson.of[app.learning].cards.map((card) => part('card', cardFace(card)))),
      T.lesson.of[app.learning].before.map((text) => h('p', {}, text)),
    ],
    end: [button(signed('back', T.close), () => open(null), 'plaque away'), button(signed('help', T.lesson.start), () => startLesson(app.learning), 'red')],
  }),
  locklist: () => {
    const { done } = Progress.getLocks();
    const game = app.lockGame ?? gameOf(app.lockAt);
    const all = placesOf(game);
    const sizes = [...new Set(all.map((at) => LOCKS[at].hands[0].length))];
    return {
      title: T.locks.title,
      // Another game's are shown at once, and only opened once one is chosen.
      top: tabs(T.locks.title, Object.fromEntries(LOCK_GAMES.map((id) => [id, pictured(id)])), Object.fromEntries(LOCK_GAMES.map((id) => [id, T.games[id].name])), game, (id) => { app.lockGame = id; }),
      body: [
        h('p', {}, T.locks.notes[game]),
        h('p', { class: 'label' }, T.locks.count(all.filter((at) => done.includes(at)).length, all.length)),
        sizes.map((size) => [h('h3', {}, T.locks.size(size)), part('lock-list', all.filter((at) => LOCKS[at].hands[0].length === size).map((at) => h('button', { type: 'button', class: `lock-no${done.includes(at) ? ' done' : ''}`, 'aria-current': at === app.lockAt ? 'true' : null, 'aria-label': done.includes(at) ? `${numberOf(at)}, ${T.locks.isOpen}` : null, onclick: () => openLock(at) }, String(numberOf(at)))))]),
      ],
    };
  },
  hint: () => ({
    title: T.hints.title,
    body: [h('p', {}, T.hints.tips[app.hint])],
    end: [button(signed('hint', T.hints.off), () => { saveSettings({ hints: false }); open(null); }, 'plaque'), button(signed('fine', T.hints.ok), () => open(null), 'red')],
  }),
  // The games that show their result at the table have only this left to say.
  taught: () => ({
    title: T.lesson.done,
    body: [part('quote', h('img', { src: portrait('vasile', 'vesel'), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people.vasile.name), h('span', {}, T.lesson.of[app.game.lesson].end)))],
    end: afterLesson(),
  }),
};
