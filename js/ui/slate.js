// ui/slate.js
// A small slate with the score drawn on it in chalk, a line for each side.
// A finger or the arrows go along it, and what's written below says how things
// stood there.

import { h } from '../dom.js';
import { spread, telling } from '../path.js';

const EDGE = 0.07; // above and below the lines, of the height
const ROOMY = 0.15; // the same, with numbers there
const MOST = 24; // rounds that can have a dot each
const minus = (n) => String(n).replace('-', '−');
const part = (cls, ...children) => h('div', { class: cls }, ...children);
let drawn = 0;

/** points: [[value by side]], from the start on. names: of the sides, the
 *  player's first. told(i): what's said about a point. goal: { value, label }
 *  or null, a line to be reached. marked: a dot for each point, and with two
 *  sides its number too. fresh: it's being drawn as you look. */
export function createSlate({ title, points, names, told, goal = null, marked = false, fresh = true }) {
  const all = [...points.flat(), 0, ...(goal ? [goal.value] : [])];
  const [low, high] = [Math.min(...all), Math.max(...all, 1)];
  const last = points.length - 1;
  const dotted = marked && last <= MOST;
  const numbered = dotted && names.length === 2;
  const edge = numbered ? ROOMY : EDGE;
  const x = (i) => i / last;
  const y = (value) => edge + (1 - edge * 2) * (1 - (value - low) / (high - low));
  const at = (left, top) => `left: ${(left * 100).toFixed(2)}%; top: ${(top * 100).toFixed(2)}%`;
  const rough = `chalk-${++drawn}`;
  const line = (side) => points.map((row, i) => `${i ? 'L' : 'M'}${(x(i) * 100).toFixed(2)} ${(y(row[side]) * 100).toFixed(2)}`).join('');

  const drawing = h('div', { class: `lines${fresh ? ' fresh' : ''}` });
  // The player's line goes on last, over the others.
  drawing.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <filter id="${rough}" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="grain"/><feDisplacementMap in="SourceGraphic" in2="grain" scale="2.6" result="shaken"/><feColorMatrix in="grain" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.4" result="holes"/><feComposite in="shaken" in2="holes" operator="in"/></filter>
    ${low < 0 ? `<rect class="minus" y="${y(0) * 100}" width="100" height="${100 - y(0) * 100}"/>` : ''}
    <path class="ground" d="M0 ${y(0) * 100}H100"/>
    ${goal ? `<path class="goal" d="M0 ${y(goal.value) * 100}H100"/>` : ''}
    <g style="filter: url(#${rough})">${names.map((_, side) => `<path class="side-${side}" d="${line(side)}"/>`).reverse().join('')}</g></svg>`;

  if (dotted) drawing.append(...names.flatMap((_, side) => points.slice(1, -1).map((row, i) => h('i', { class: `mark side-${side}`, style: at(x(i + 1), y(row[side])) }))).reverse());
  const aim = goal && h('span', { class: 'aim', style: at(0, y(goal.value)) }, goal.label);
  if (numbered) {
    // The higher of the two has its numbers above, the lower one below. As many
    // as there's room for, so it's done again when the slate gets another size.
    const above = (i, side) => (points[i][side] === points[i][1 - side] ? side === 0 : points[i][side] > points[i][1 - side]);
    const numbers = names.flatMap((_, side) => telling(points.map((row) => row[side])).map((i, rank) => ({ rank, el: h('b', { class: `number side-${side}${above(i, side) ? ' above' : ''}`, style: at(x(i), y(points[i][side])) }, minus(points[i][side])) })))
      .sort((a, b) => a.rank - b.rank).map(({ el }) => el);
    drawing.append(...numbers);
    new ResizeObserver(() => {
      const taken = [aim, ...drawing.querySelectorAll('.mark')].filter(Boolean).map((el) => el.getBoundingClientRect());
      const meets = (a, b) => a.left < b.right + 2 && b.left < a.right + 2 && a.top < b.bottom && b.top < a.bottom;
      const all = drawing.getBoundingClientRect();
      numbers.forEach((el) => {
        const box = el.getBoundingClientRect();
        const fits = box.right < all.right - 8 && !taken.some((one) => meets(box, one));
        el.style.visibility = fits ? '' : 'hidden';
        if (fits) taken.push(box);
      });
    }).observe(drawing);
  }

  const dots = names.map((_, side) => h('i', { class: `dot side-${side}` }));
  const pointer = h('i', { class: 'pointer' });
  const below = h('p', { class: 'told', 'aria-hidden': 'true' });
  const range = h('input', { type: 'range', min: 0, max: last, step: 1, 'aria-label': title });
  range.value = last;
  function show() {
    const i = Number(range.value);
    pointer.style.left = `${x(i) * 100}%`;
    dots.forEach((dot, side) => { dot.style.cssText = at(x(i), y(points[i][side])); });
    below.textContent = told(i);
    range.setAttribute('aria-valuetext', told(i));
  }
  range.addEventListener('input', show);
  show();

  const places = spread(points[last].map(y), 0.17);
  return h('figure', { class: `board${numbered ? ' numbered' : ''}` },
    h('figcaption', {}, title),
    part('graph',
      part('plot', drawing, aim, pointer, dots, range),
      h('div', { class: 'ends', 'aria-hidden': 'true' }, names.map((name, side) => h('span', { class: `side-${side}`, style: `top: ${places[side] * 100}%` }, h('b', {}, minus(points[last][side])), name)))),
    below);
}
