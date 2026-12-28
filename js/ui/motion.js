// ui/motion.js
// Things that move from where they were to where they are now. Without this a
// card jumps to its new place, since a layout has nothing in between.

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const flying = new WeakMap(); // element -> how it's moving now

/** How far an element still is from its place, in its own pixels. */
export function away(el) {
  if (flying.get(el)?.playState !== 'running') return [0, 0];
  const [x = 0, y = 0] = getComputedStyle(el).translate.split(' ').map((n) => parseFloat(n) || 0);
  return [x, y];
}

/** Comes to its place from (x, y) away from it. lift: on the way it's held
 *  this high above the others. */
export function glide(el, [x, y], { ms = 200, delay = 0, lift = 0 } = {}) {
  flying.get(el)?.cancel();
  if (still()) return;
  const steps = lift
    ? [{ translate: `${x}px ${y}px` }, { translate: `${x}px ${y - lift}px`, offset: 0.25 }, { translate: `0px ${-lift}px`, offset: 0.72 }, { translate: '0px 0px' }]
    : [{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }];
  // Added to what the styles say, so a card that's lower for a reason stays so.
  flying.set(el, el.animate(steps, { duration: ms, delay, easing: lift ? 'ease-in-out' : 'cubic-bezier(.2, .8, .4, 1)', fill: 'backwards', composite: 'add' }));
}

/** No, not this one. */
export function shake(el) {
  if (still()) return;
  el.animate([0, -7, 6, -4, 2, 0].map((x) => ({ translate: `${x}px 0px` })), { duration: 280, composite: 'add' });
}

/** The middle of a box, seen from another element, in that one's own pixels:
 *  on a large screen those are larger than the window's. */
export function middleIn(el, box) {
  const own = el.getBoundingClientRect();
  const zoom = own.width / el.offsetWidth || 1;
  return [(box.left + box.width / 2 - own.left) / zoom, (box.top + box.height / 2 - own.top) / zoom];
}
