// press.js
// Every button goes down the same way: a little lower while it's held (in
// css/base.css), and back up after the click. Many clicks draw the page again, and
// with it the button, so the one that then lies in its place comes up instead.

import { still } from './motion.js';

// Things that are lifted, turned or slid by the hand answer in their own way.
const OTHERWISE = '.card, .held, .sit, .haul, .bubble, .acorn';
const RISE = [{ translate: '0 2px' }, { translate: '0 2px', offset: 0.35 }, { translate: '0 0' }];

const sameSpot = (a, b) => Math.abs(a.left - b.left) < 6 && Math.abs(a.top - b.top) < 12 && Math.abs(a.height - b.height) < 12;

export function watchPresses() {
  addEventListener('click', (e) => {
    const pressed = e.target.closest?.('button, a.btn');
    if (!pressed || pressed.disabled || pressed.matches(OTHERWISE) || still()) return;
    const spot = pressed.getBoundingClientRect();
    requestAnimationFrame(() => {
      let now = pressed;
      if (!now.isConnected) {
        now = document.elementFromPoint(spot.left + spot.width / 2, spot.top + spot.height / 2)?.closest('button, a.btn');
        if (!now || now.matches(OTHERWISE) || !sameSpot(now.getBoundingClientRect(), spot)) return;
      }
      // A tab is part of the page under it, so only what's on it moves.
      (now.matches('.tab') ? [...now.children] : [now]).forEach((el) => el.animate(RISE, { duration: 190, easing: 'ease-out' }));
    });
  }, { capture: true });
}
