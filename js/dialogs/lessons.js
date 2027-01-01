// dialogs/lessons.js
// Lessons, tips and the list of locks.

import { T } from '../text.js';
import { saveSettings } from '../settings.js';
import { button, cardFace, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import { LOCKS } from '../data/locks.js';
import { app } from '../app.js';
import { open } from '../view.js';
import { leaveTable, startLesson } from '../flow/starts.js';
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
    return {
      title: T.locks.title,
      body: [
        h('p', {}, T.locks.note),
        h('p', { class: 'label' }, T.locks.count(done.length, LOCKS.length)),
        [3, 4, 5].map((size) => [h('h3', {}, T.locks.size(size)), part('lock-list', LOCKS.map((lock, i) => lock.hands[0].length === size && h('button', { type: 'button', class: `lock-no${done.includes(i) ? ' done' : ''}`, 'aria-current': i === app.lockAt ? 'true' : null, 'aria-label': done.includes(i) ? `${i + 1}, ${T.locks.isOpen}` : null, onclick: () => openLock(i) }, String(i + 1))))]),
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
