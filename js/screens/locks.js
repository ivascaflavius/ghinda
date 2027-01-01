// screens/locks.js
// A lock: the end of a round, to be solved.

import { T } from '../text.js';
import { IDS } from '../ai/characters.js';
import { button, h, part, signed, suitImage } from '../dom.js';
import * as Progress from '../progress.js';
import { LOCKS } from '../data/locks.js';
import { gameOf, numberOf, placesOf } from '../lockset.js';
import { createBoard, goalOf } from '../ui/lockboard.js';
import { app } from '../app.js';
import { go, open, render } from '../view.js';
import { carve, OPENED } from '../raboj.js';
import { choose } from '../flow/saved.js';
import { notched, say } from '../tell.js';

// The buttons under a lock: other ones once it's over.
function lockFoot() {
  const last = app.lockAt === placesOf(gameOf(app.lockAt)).at(-1);
  return part('row lock-foot',
    button(signed('back', T.back), () => { choose(gameOf(app.lockAt)); go('setup'); }, 'plaque'),
    button(signed('locks', T.locks.list), () => { app.lockGame = null; open('locklist'); }, 'plaque'),
    !lockEnd ? button(signed('hint', T.locks.help), () => app.board.help(), 'plaque') : null,
    lockEnd && (lockEnd.open && !last ? button(signed('next', T.locks.next), () => openLock(app.lockAt + 1), 'red') : button(signed('again', T.locks.retry), () => openLock(app.lockAt), 'red')));
}
export function openLock(n) {
  app.lockAt = n;
  app.lockGame = null;
  Progress.setLocks({ ...Progress.getLocks(), at: n });
  app.dialog = null;
  app.under = [];
  app.seen = null; // drawn as if it had just been entered
  render();
}
function lockDone(end) {
  lockEnd = end;
  const { done, at } = Progress.getLocks();
  if (end.open && !end.helped && !done.includes(app.lockAt)) {
    Progress.setLocks({ done: [...done, app.lockAt], at });
    if (done.length + 1 >= OPENED) notched(carve('lacatus'));
  }
  document.querySelector('.lock-foot')?.replaceWith(lockFoot());
}
let lockEnd = null; // how the lock on the table came out

export default {

  locks: () => {
    app.board?.stop();
    const lock = LOCKS[app.lockAt];
    const guests = IDS.map((_, i) => IDS[(app.lockAt + i) % IDS.length]);
    lockEnd = null;
    app.board = createBoard({ lock, people: [null, ...guests.slice(0, lock.hands.length - 1)], say, onEnd: lockDone });
    const now = app.board;
    app.arrived.then(() => { if (app.board === now) now.begin(); });
    return [
      h('header', { class: 'lock-head' },
        h('h2', {}, T.locks.one(numberOf(app.lockAt))),
        h('p', {}, h('b', {}, goalOf(lock)), lock.trump && h('span', { class: 'lock-trump' }, `${T.table.trump}:`, suitImage(lock.trump, T.suits[lock.trump])))),
      app.board.el,
      lockFoot(),
    ];
  },
};
