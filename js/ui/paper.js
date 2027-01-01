// ui/paper.js
// How a sheet of paper comes and goes: what lies on its edge, what moves on it
// and how it sounds.

import { h, prop } from '../dom.js';
import { playSound } from '../audio.js';
import { still } from './motion.js';
import { app } from '../app.js';

export function sidesOf(row) {
  row.parentNode.classList.toggle('before', row.scrollLeft > 4);
  row.parentNode.classList.toggle('after', row.scrollWidth - row.clientWidth - row.scrollLeft > 4);
}

// Pictures in a dialog are drawn together with it if they're here, and fade in
// if they aren't yet.
export function comeIn(el) {
  el.querySelectorAll('img').forEach((img) => {
    img.decoding = 'sync';
    if (img.complete) return;
    img.classList.add('late');
    const here = () => img.classList.replace('late', 'here');
    img.addEventListener('load', here, { once: true });
    img.addEventListener('error', here, { once: true });
  });
}

// A dialog is drawn anew after each choice, and an acorn would be on the other
// side at once, so it's slid over from where it was.
export const switches = (el) => new Map([...el.querySelectorAll('.acorn')].map((one) => [one.textContent, one.getAttribute('aria-checked')]));
export function slideOver(el, was) {
  el.querySelectorAll('.acorn').forEach((one) => {
    const now = one.getAttribute('aria-checked');
    if ((was.get(one.textContent) ?? now) === now || still()) return;
    const ends = [{ translate: '0 0' }, { translate: '54px 0' }];
    one.querySelector('i').animate(now === 'true' ? ends : ends.reverse(), { duration: 180, easing: 'ease-out', pseudoElement: '::before' });
  });
}
// The red ribbon goes over from the leaf that was open.
export function ribbon(tab, from) {
  const to = tab?.getBoundingClientRect();
  if (!to || still() || Math.abs(to.top - from.top) > 12) return;
  const zoom = to.width / tab.offsetWidth || 1;
  const red = h('i', { class: 'ribbon', 'aria-hidden': 'true' });
  tab.append(red);
  tab.classList.add('ribboned');
  red.animate([{ translate: `${(from.left - to.left) / zoom}px 0`, width: `${from.width / zoom}px` }, { translate: '0 0', width: `${to.width / zoom}px` }], { duration: 200, easing: 'ease-out' })
    .onfinish = () => { red.remove(); tab.classList.remove('ribboned'); };
}

// What somebody left on the edge of a dialog, or of the result.
const LEFT = { about: ['palarie-neagra', 'pipa'], records: ['raboj', 'pisica-spate'], hint: ['tablita'], won: ['sticla', 'pahare'], lost: ['sticla', 'cana'], feast: ['sticla', 'pahare', 'stergar'] };
// These come over the edge too: a brim, a tail, a towel.
const OVER = { 'palarie-paie': 'palarie-paie-fata', 'palarie-neagra': 'palarie-neagra-fata', 'pisica-spate': 'pisica-spate', stergar: 'stergar' };
// At the table it's the hat of somebody who's playing.
const HATS = { vasile: 'palarie-paie', aron: 'palarie-neagra' };
const leftOn = (id) => (['pause', 'round'].includes(id) ? [HATS[app.game.people.find((person) => HATS[person])]].filter(Boolean) : LEFT[id] ?? []);
export function framed(cls, what, paper) {
  const names = leftOn(what);
  return h('div', { class: `frame ${cls}` }, names.filter((name) => OVER[name] !== name).map((name) => prop(name)), paper,
    names.filter((name) => OVER[name]).map((name) => prop(OVER[name], name)));
}
// Only where there's room above the edge.
export function makeRoom() {
  document.querySelectorAll('.frame').forEach((frame) => frame.classList.toggle('bare', frame.getBoundingClientRect().top < 86));
}

// Everything on paper sounds like it: a page turned as it opens, or put away.
// A result has a sound of its own, and so has a drawer.
const PAGES = ['locks', 'origin', 'looks', 'targ', 'sezatoare'];
export function rustle(fresh) {
  if (app.dialog !== app.shown) {
    if (app.dialog === 'round') return;
    if (app.shown !== 'round' || app.dialog) playSound(app.dialog ? 'page' : 'leaf');
  } else if (fresh) playSound('fila');
  else if (app.screen !== app.seen) {
    if (PAGES.includes(app.screen)) playSound('page');
    else if (app.screen === 'chest' && app.seen === 'cover' || app.screen === 'cover' && app.seen === 'chest') playSound('door');
    else if (app.screen === 'chest' && [...PAGES, 'setup'].includes(app.seen)) playSound('leaf');
  }
}
