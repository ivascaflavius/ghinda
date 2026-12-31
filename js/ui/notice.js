// ui/notice.js
// The one small board that comes down from the top edge with something to tell.
// What somebody at the table says goes in the bubble by their face instead.

import { h } from '../dom.js';

const SEEN = 1500; // after this long it's been noticed, and needn't come again
let queue = [];
let now = null; // { ..., since, timer }

const board = () => document.getElementById('notch');

function next() {
  clearTimeout(now?.timer);
  now = queue.shift() ?? null;
  const el = board();
  el.classList.remove('show');
  if (!now) return;
  const { picture, face, title, text, ms, onclick, say } = now;
  el.replaceChildren(h('button', { type: 'button', onclick: () => { next(); onclick?.(); } }, h('img', { class: face ? 'face' : null, src: picture, alt: '' }), h('span', {}, h('b', {}, title), text)));
  void el.offsetWidth; // starts the animation again
  el.classList.add('show');
  now.since = performance.now();
  now.timer = setTimeout(next, ms);
  say?.(`${title}: ${text}`);
}

/** picture, title, text: what's on it. face: the picture is of somebody.
 *  reply: an answer to a tap, so it doesn't wait for its turn, and is of no
 *  use later. here: of no use once the player is elsewhere;
 *  missed: called if that was before it could be read. A tap takes the board away, and does onclick if there is one. */
export function notice({ ms = 4200, reply = false, ...rest }) {
  const one = { ms, reply, ...rest };
  if (!reply) queue.push(one);
  else {
    queue = queue.filter((other) => !other.reply);
    if (now && !now.reply && performance.now() - now.since < SEEN) queue.unshift({ ...now });
    queue.unshift(one);
  }
  if (!now || reply) next();
}

/** The player went elsewhere. */
export function hushHere() {
  const gone = queue.filter((one) => one.here);
  if (now?.here && performance.now() - now.since < now.ms / 2) gone.push(now);
  queue = queue.filter((one) => !one.here);
  if (now?.here) next();
  gone.forEach(({ missed }) => missed?.());
}
