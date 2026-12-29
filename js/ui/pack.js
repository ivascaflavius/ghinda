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
  const both = stage.querySelector('.both');
  if (still() || !a.width || !b.width) return;
  const img = h('img', { class: 'flying-card', src: both.querySelector(both.matches('.turned') ? '.other img' : 'img').src, alt: '', draggable: 'false' });
  img.decoding = 'sync';
  Object.assign(img.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
  document.body.append(img);
  from.classList.add('taken-out');
  to.classList.add('taken-out');
  const land = () => { img.remove(); to.classList.remove('taken-out'); };
  const flight = img.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3, .7, .2, 1)' });
  flight.onfinish = land;
  flight.oncancel = land;
}

const big = (name, french) => [
  h('img', { src: pictureOf(name, !!french && !name.startsWith('verso')), alt: '', width: 320, height: 520, draggable: 'false' }), // there at once
  h('img', { class: 'sharp', src: largeOf(name, french), alt: '', width: 500, height: 812, draggable: 'false', onerror: (e) => e.target.remove() }),
];

/** One card. back: the name of its other side, or null if it has none to show. */
export function viewer({ card, french, back, turned, says, onTurn, onStep }) {
  const faces = h('div', { class: `both${turned && back ? ' turned' : ''}` }, h('div', { class: 'side' }, big(card, french)), back && h('div', { class: 'side other' }, big(back)));
  const stage = h('div', { class: 'stage' }, faces);
  const act = (cls, label, sign, onclick) => h('button', { type: 'button', class: `btn plaque ${cls}`, 'aria-label': label, title: label, onclick }, sign);
  const icon = (name) => h('img', { class: 'sign-of', src: `images/${name}.webp`, alt: '', draggable: 'false' });
  const turn = () => onTurn(faces.classList.toggle('turned'));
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
  // A swipe goes on to the next one, a tap brings it closer.
  let from = null;
  stage.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener('pointercancel', () => { from = null; });
  stage.addEventListener('pointerup', (e) => {
    if (!from) return;
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
    from = null;
    if (!near && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) { onStep(dx < 0 ? 1 : -1); return; }
    if (Math.hypot(dx, dy) > 8) return;
    const box = faces.getBoundingClientRect();
    closer((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  });
  return h('div', { class: 'viewer', 'data-own-pack': true }, stage, h('div', { class: 'row viewer-does' },
    act('step', says.before, '‹', () => onStep(-1)), back && act('', says.turn, icon('maini/schimb'), turn), loupe, act('step', says.after, '›', () => onStep(1))));
}
