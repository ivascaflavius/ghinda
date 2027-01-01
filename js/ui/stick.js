// ui/stick.js
// The tally stick itself: ten notches to each, in the order they're listed, and
// the knife that cuts a new one.

import { h, part } from '../dom.js';
import { has, NOTCHES } from '../raboj.js';

const EACH = 10;

// fresh: those that are cut while it's being looked at, one after the other.
function stick(n, fresh = []) {
  const ids = NOTCHES.slice(n * EACH, (n + 1) * EACH);
  const at = (i) => `${14.5 + (i * 71) / (EACH - 1)}%`;
  const first = ids.findIndex((id) => fresh.includes(id));
  return h('div', { class: `stick${fresh.length ? ' being-cut' : ''}`, 'aria-hidden': 'true' }, h('img', { class: 'bat', src: 'images/things/bat.webp', alt: '', width: 1300, height: 107, draggable: 'false' }),
    ids.map((id, i) => h('i', { class: `nick${has(id) ? ' deep' : ''}${fresh.includes(id) ? ' new-one' : ''}`, style: `left: ${at(i)}; --lean: ${((i * 7 + n * 3) % 5) - 2}deg` })),
    first >= 0 && h('span', { class: 'knife', style: `left: ${at(first)}` }, h('img', { src: 'images/things/cutit.webp', alt: '', draggable: 'false' }), [1, 2, 3].map((one) => h('img', { class: 'chip', src: `images/things/aschie-${one}.webp`, alt: '', draggable: 'false' }))));
}

/** All of them. */
export const sticks = () => part('sticks', Array.from({ length: Math.ceil(NOTCHES.length / EACH) }, (_, n) => stick(n)));
/** The one that a new notch is on. */
export const stickOf = (fresh, now) => stick(Math.floor(NOTCHES.indexOf(fresh[0]) / EACH), now ? fresh : []);
