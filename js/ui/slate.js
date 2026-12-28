// ui/slate.js
// A small slate with the score drawn on it in chalk, a line for each side.
// A finger or the arrows go along it, and what's written below says how things
// stood there.

import { h } from '../dom.js';
import { spread } from '../path.js';

const EDGE = 0.07; // above and below the lines, of the height
const part = (cls, ...children) => h('div', { class: cls }, ...children);
let drawn = 0;

/** points: [[value by side]], from the start on. names: of the sides, the
 *  player's first. told(i): what's said about a point. goal: { value, label }
 *  or null, a line to be reached. fresh: it's being drawn as you look. */
export function createSlate({ title, points, names, told, goal = null, fresh = true }) {
  const all = [...points.flat(), 0, ...(goal ? [goal.value] : [])];
  const [low, high] = [Math.min(...all), Math.max(...all, 1)];
  const last = points.length - 1;
  const x = (i) => i / last;
  const y = (value) => EDGE + (1 - EDGE * 2) * (1 - (value - low) / (high - low));
  const at = (left, top) => `left: ${(left * 100).toFixed(2)}%; top: ${(top * 100).toFixed(2)}%`;
  const rough = `chalk-${++drawn}`;
  const line = (side) => points.map((row, i) => `${i ? 'L' : 'M'}${(x(i) * 100).toFixed(2)} ${(y(row[side]) * 100).toFixed(2)}`).join('');

  const drawing = h('div', { class: `lines${fresh ? ' fresh' : ''}` });
  // The player's line goes on last, over the others.
  drawing.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <filter id="${rough}" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="grain"/><feDisplacementMap in="SourceGraphic" in2="grain" scale="2.6" result="shaken"/><feColorMatrix in="grain" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.4" result="holes"/><feComposite in="shaken" in2="holes" operator="in"/></filter>
    <path class="ground" d="M0 ${y(0) * 100}H100"/>
    ${goal ? `<path class="goal" d="M0 ${y(goal.value) * 100}H100"/>` : ''}
    <g style="filter: url(#${rough})">${names.map((_, side) => `<path class="side-${side}" d="${line(side)}"/>`).reverse().join('')}</g></svg>`;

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
  return h('figure', { class: 'board' },
    h('figcaption', {}, title),
    part('graph',
      part('plot', drawing, goal && h('span', { class: 'aim', style: at(0, y(goal.value)) }, goal.label), pointer, dots, range),
      h('div', { class: 'ends', 'aria-hidden': 'true' }, names.map((name, side) => h('span', { class: `side-${side}`, style: `top: ${places[side] * 100}%` }, h('b', {}, String(points[last][side]).replace('-', '−')), name)))),
    below);
}
