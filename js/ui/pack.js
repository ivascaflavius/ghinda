// ui/pack.js
// The pack laid out, and a single card held close: turned over, brought nearer
// and passed on to the next.

import { h } from '../dom.js';
import { largeOf, pictureOf } from '../franceze.js';
import { still } from './motion.js';

/** Puts the cards in another order: they're gathered in one pile, or two when
 *  the pack is cut, and laid out again. */
export function gather(list, order, how) {
  const items = [...list.children];
  const before = new Map(items.map((el) => [el, el.getBoundingClientRect()]));
  list.append(...order.map((card) => items.find((el) => el.dataset.card === card)));
  if (still()) return;
  const all = list.getBoundingClientRect();
  const view = list.closest('.scroll').getBoundingClientRect();
  const middle = { x: all.left + all.width / 2, y: (Math.max(all.top, view.top) + Math.min(all.bottom, view.bottom)) / 2 };
  [...list.children].forEach((el, i) => {
    const now = el.getBoundingClientRect();
    const was = before.get(el);
    const zoom = now.width / el.offsetWidth || 1;
    const away = (x, y, turn = 0) => ({ transform: `translate(${(x - now.left) / zoom}px, ${(y - now.top) / zoom}px) rotate(${turn}deg)` });
    const side = how === 'cut' ? (i < order.length / 2 ? 0.62 : -0.62) * now.width : 0;
    const x = middle.x - now.width / 2;
    const y = middle.y - now.height / 2 - i * 0.4;
    const wry = how === 'shuffle' ? (i % 7) * 3 - 9 : 0;
    el.style.zIndex = String(i);
    el.animate([
      { ...away(was.left, was.top), offset: 0 },
      { ...away(x + side, y, wry), offset: 0.38 },
      { ...away(x + (how === 'shuffle' ? ((i % 2) * 2 - 1) * now.width * 0.4 : side), y, -wry), offset: 0.5 },
      { ...away(x, y), offset: 0.62 },
      { transform: 'none', offset: 1 },
    ], { duration: 950, delay: i * 5, fill: 'backwards', easing: 'ease-in-out' }).onfinish = () => { el.style.zIndex = ''; };
  });
}

/** A card on its way between its place in the pack and being held close. Neither
 *  end shows it meanwhile. out: it's being taken out. */
export function fly(from, to, out) {
  if (!from || !to) return;
  const stage = out ? to : from;
  const list = (out ? from : to).closest('.scroll');
  list.querySelectorAll('.taken-out').forEach((el) => el.classList.remove('taken-out'));
  if (!out) to.scrollIntoView({ block: 'nearest' });
  const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
  const both = stage.querySelector('.slide:last-child .both'); // the other is on its way out
  if (still() || !a.width || !b.width) return;
  const img = h('img', { class: 'flying-card', src: both.querySelector(both.matches('.turned') ? '.other img' : 'img').src, alt: '', draggable: 'false' });
  img.decoding = 'sync';
  Object.assign(img.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
  // As it'll be where it lands, or the change could be seen.
  const like = getComputedStyle(out ? both.firstElementChild : to);
  img.style.boxShadow = like.boxShadow;
  document.body.append(img);
  from.classList.add('taken-out');
  to.classList.add('taken-out');
  // Taken away only once the one under it has been drawn.
  const land = () => { to.classList.remove('taken-out'); requestAnimationFrame(() => requestAnimationFrame(() => img.remove())); };
  const flight = img.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.45, .05, .2, 1)' });
  flight.onfinish = land;
  flight.oncancel = land;
}

const big = (name, french) => [
  h('img', { src: pictureOf(name, !!french && !name.startsWith('verso')), alt: '', width: 320, height: 520, draggable: 'false' }), // there at once
  h('img', { class: 'sharp', src: largeOf(name, french), alt: '', width: 500, height: 812, draggable: 'false', onerror: (e) => e.target.remove() }),
];

// The ones before and after, so they're there when they're wanted.
let ready = [];
const fetchAhead = (cards, french) => { ready = cards.flatMap((card) => [pictureOf(card, french && !card.startsWith('verso')), largeOf(card, french)]).map((src) => Object.assign(new Image(), { src })); };

/** One card. back: the name of its other side, or null if it has none to show.
 *  next(step): which one is that many places away. onStep(step): it's gone there. */
export function viewer({ card, french, back, turned, says, next, onTurn, onStep }) {
  // Only what's in a slide is ever turned: seen through, it would lose its other side.
  const slide = (name, over) => h('div', { class: 'slide' }, h('div', { class: `both${over && back ? ' turned' : ''}` }, h('div', { class: 'side' }, big(name, french)), back && h('div', { class: 'side other' }, big(back))));
  let now = slide(card, turned);
  const stage = h('div', { class: 'stage' }, now);
  const faces = () => now.firstElementChild;
  const act = (cls, label, sign, onclick) => h('button', { type: 'button', class: `btn plaque small ${cls}`, 'aria-label': label, title: label, onclick }, sign);
  const icon = (name) => h('img', { class: 'sign-of', src: `images/${name}.webp`, alt: '', draggable: 'false' });
  const turn = () => onTurn(faces().classList.toggle('turned'));
  const ahead = () => fetchAhead([next(1), next(-1)], french);
  ahead();
  let near = false;
  // Twice as large, around the place that was touched.
  const closer = (x = 0.5, y = 0.5) => {
    near = !near;
    stage.classList.toggle('near', near);
    loupe.setAttribute('aria-pressed', String(near));
    loupe.setAttribute('aria-label', near ? says.far : says.near);
    loupe.title = near ? says.far : says.near;
    stage.scrollTo(x * stage.scrollWidth - stage.clientWidth / 2, y * stage.scrollHeight - stage.clientHeight / 2);
  };
  const loupe = act('', says.near, icon('setari/semne'), () => closer());
  loupe.setAttribute('aria-pressed', 'false');
  // The one there was goes on the way it was going and fades, and the next comes
  // after it. dx: how far it was already pulled. Asked for again and again, it's quicker.
  let moving = [];
  let last = -Infinity;
  const seen = (dx) => String(Math.max(0.25, 1 - Math.abs(dx) / 170));
  const step = (way, dx = 0) => {
    if (near) closer();
    moving.forEach((one) => one.finish());
    moving = [];
    const old = now;
    now = slide(next(way), faces().matches('.turned'));
    if (still()) old.replaceWith(now);
    else {
      stage.append(now);
      const far = stage.clientWidth * 0.3 * way;
      const timing = { duration: performance.now() - last < 350 ? 130 : 260, easing: 'cubic-bezier(.25, .6, .3, 1)', fill: 'backwards' };
      const leaving = old.animate([{ transform: `translateX(${dx}px)`, opacity: seen(dx) }, { transform: `translateX(${dx - far}px)`, opacity: 0 }], { ...timing, fill: 'both' });
      leaving.onfinish = () => old.remove();
      moving = [leaving, now.animate([{ transform: `translateX(${far}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], timing)];
    }
    last = performance.now();
    onStep(way);
    ahead();
  };
  // Pulled aside it comes along, and goes on to the next one if that's far
  // enough. A tap brings it closer.
  let from = null;
  const pull = (dx) => { now.style.transform = dx ? `translateX(${dx}px)` : ''; now.style.opacity = dx ? seen(dx) : ''; };
  const letBack = () => {
    const dx = from?.dx;
    from = null;
    if (!dx) return;
    pull(0);
    if (!still()) moving = [now.animate([{ transform: `translateX(${dx}px)`, opacity: seen(dx) }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' })];
  };
  stage.addEventListener('pointerdown', (e) => { if (e.isPrimary) from = { x: e.clientX, y: e.clientY, at: e.timeStamp, dx: 0 }; });
  stage.addEventListener('pointermove', (e) => {
    if (!from || near || !e.isPrimary) return;
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
    if (!from.dx) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      moving.forEach((one) => one.finish());
      stage.setPointerCapture(e.pointerId);
    }
    from.dx = dx * 0.7 || 1; // a little held back, as the paper ends nearby
    if (!still()) pull(from.dx);
  });
  stage.addEventListener('pointercancel', letBack);
  stage.addEventListener('pointerup', (e) => {
    if (!from || !e.isPrimary) return;
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
    if (from.dx) {
      const quick = Math.abs(dx) > 24 && e.timeStamp - from.at < 250;
      if (Math.abs(dx) < 60 && !quick) { letBack(); return; }
      from = null;
      step(dx < 0 ? 1 : -1, still() ? 0 : dx * 0.7);
      return;
    }
    from = null;
    if (Math.hypot(dx, dy) > 8) return;
    const box = faces().getBoundingClientRect();
    closer((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  });
  return h('div', { class: 'viewer', 'data-own-pack': true }, stage, h('div', { class: 'row viewer-does' },
    act('step', says.before, '‹', () => step(-1)), back && act('', says.turn, icon('maini/schimb'), turn), loupe, act('step', says.after, '›', () => step(1))));
}
