// rope.js
// How far a long page has been read: an acorn on a string, beside it. The browser's
// own bar is another on every system, and on some it pushes the page aside. The
// page is still scrolled by the browser; this only shows where it is, and the
// acorn can be pulled.
import { h } from '../dom.js';

const ACORN = 34; // as high as it is in the styles
const [WAVE, BEND] = [120, 2.4]; // the string isn't straight: as it's drawn in tools/images/pictures.py
const FADES = 10; // the page fades at its two ends, and the string stays between them
const ropes = new WeakMap(); // page → what puts its acorn in its place

function hang(page) {
  const acorn = h('i');
  const rope = h('div', { class: 'rope', 'aria-hidden': 'true' }, acorn);
  page.after(rope);
  let way = 0; // how far the acorn goes
  let long = 0; // and the page meanwhile
  const follow = () => {
    const y = long > 0 ? Math.min(1, Math.max(0, page.scrollTop / long)) * way : 0;
    acorn.style.transform = `translate(${(BEND * Math.sin(((y + ACORN / 2) / WAVE) * 2 * Math.PI)).toFixed(2)}px, ${y}px)`;
  };
  const fit = () => {
    long = page.scrollHeight - page.clientHeight;
    const high = page.offsetHeight - 2 * FADES;
    way = high - ACORN;
    rope.hidden = long < 3 || way < 20;
    if (rope.hidden) return;
    rope.style.left = `${page.offsetLeft + page.offsetWidth}px`;
    rope.style.top = `${page.offsetTop + FADES}px`;
    rope.style.height = `${high}px`;
    follow();
  };
  page.addEventListener('scroll', () => { if (page.scrollHeight - page.clientHeight !== long) fit(); else follow(); }, { passive: true });
  // What's in it may grow by itself: a picture that comes, a part that opens.
  const watch = new ResizeObserver(fit);
  watch.observe(page);
  [...page.children].forEach((one) => watch.observe(one));

  // Pulled, it takes the page along. Anywhere else on the string, it goes there.
  let held = null;
  const at = (y) => { const box = rope.getBoundingClientRect(); return (y - box.top) * (rope.offsetHeight / box.height); }; // the page may be enlarged
  const pull = (y) => { page.scrollTop = Math.max(0, Math.min(1, (at(y) - held) / way)) * long; };
  rope.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    e.preventDefault();
    const now = (page.scrollTop / long) * way;
    const on = at(e.clientY) - now;
    held = e.target === acorn || (on >= 0 && on <= ACORN) ? on : ACORN / 2;
    rope.setPointerCapture(e.pointerId);
    rope.classList.add('held');
    pull(e.clientY);
  });
  rope.addEventListener('pointermove', (e) => { if (held !== null) pull(e.clientY); });
  const drop = () => { held = null; rope.classList.remove('held'); };
  rope.addEventListener('pointerup', drop);
  rope.addEventListener('pointercancel', drop);
  // The page may have been written anew since.
  return () => { [...page.children].forEach((one) => watch.observe(one)); fit(); };
}

/** A string beside every page that's now to be seen. */
export function hangRopes() {
  document.querySelectorAll('.scroll').forEach((page) => {
    if (!ropes.has(page)) ropes.set(page, hang(page));
    ropes.get(page)();
  });
}
