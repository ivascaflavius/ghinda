// keys.js
// Playing with the keyboard. Arrows go from one thing to the next, Enter takes
// it, as Tab and Enter always have. At the table they stay among the cards that
// can be played. What else there is, main.js passes in, and T.keys lists it.

// With a mouse there's most likely a keyboard too.
export const hasKeys = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The nearest box from here in a direction: the place of one of them, or -1.
 *  Boxes: { left, right, top, bottom }. */
export function nearest(from, boxes, [dx, dy]) {
  const along = dx ? ['left', 'right'] : ['top', 'bottom'];
  const across = dx ? ['top', 'bottom'] : ['left', 'right'];
  const middle = (box, [a, b]) => (box[a] + box[b]) / 2;
  const sign = dx || dy;
  let best = -1;
  let least = Infinity;
  boxes.forEach((box, i) => {
    const ahead = (middle(box, along) - middle(from, along)) * sign;
    if (ahead < 5) return;
    const gap = Math.max(0, box[across[0]] - from[across[1]], from[across[0]] - box[across[1]]);
    if (gap > ahead * 1.5) return; // more to the side than ahead
    const cost = ahead + gap * 2 + Math.abs(middle(box, across) - middle(from, across)) * 0.3;
    if (cost < least) { least = cost; best = i; }
  });
  return best;
}

const $ = (what) => document.querySelector(what);
const all = (what, root = document) => [...root.querySelectorAll(what)].filter((el) => el.getClientRects().length && !el.closest('[inert]') && getComputedStyle(el).visibility !== 'hidden');
const plain = (text) => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

function focus(el) {
  el.focus({ preventScroll: true, focusVisible: true });
  if (el.closest('.scroll, .many')) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// From one button to the next, or along what's being read.
function walk(root, key) {
  const [dx, dy] = ARROWS[key];
  const scroll = root.querySelector('.scroll');
  const things = all('button:enabled, a[href], summary, input', root);
  const now = things.includes(document.activeElement) ? document.activeElement : null;
  const others = things.filter((el) => el !== now);
  const to = now ? others[nearest(now.getBoundingClientRect(), others.map((el) => el.getBoundingClientRect()), [dx, dy])] : things.find((el) => el.matches('.red, .spot, .drawer')) ?? things[0];
  if (dy && scroll) {
    const more = dy > 0 ? scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > 2 : scroll.scrollTop > 2;
    const near = to && scroll.contains(to) && now && Math.abs(to.getBoundingClientRect().top - now.getBoundingClientRect().top) < scroll.clientHeight / 2;
    if (more && !near) { scroll.scrollBy({ top: dy * 90, behavior: 'smooth' }); return; }
  }
  if (to) focus(to);
}

let at = 0; // the card that had the focus last, since a played one is gone

function alongHand(key) {
  const buttons = all('.panel .btn:enabled, .actions .btn:enabled');
  const cards = all('.held.can');
  const held = cards.indexOf(document.activeElement);
  const up = key === 'ArrowUp';
  const list = (up && buttons.length) || !cards.length || (!['ArrowDown', 'ArrowUp'].includes(key) && buttons.includes(document.activeElement)) ? buttons : cards;
  if (!list.length) return;
  const now = list.indexOf(document.activeElement);
  const [dx] = ARROWS[key];
  const next = now >= 0 ? now + dx : list === cards ? at : 0;
  const i = Math.max(0, Math.min(next, list.length - 1));
  if (list === cards) at = i; else if (held >= 0) at = held;
  focus(list[i]);
}

// A number is what's written on a button, or else which card it is.
function number(n) {
  const buttons = all('.panel .btn:enabled');
  const said = buttons.find((el) => el.textContent.trim() === n);
  if (said) { said.click(); return true; }
  const cards = all('.held');
  const one = !all('.panel .btn').length && cards[n - 1];
  if (one) focus(one);
  return !!one;
}
// A letter is the first one of what's written on a button at the table.
function letter(key) {
  const fit = all('.panel .btn:enabled, .actions .btn:enabled').filter((el) => plain(el.textContent)[0] === key);
  if (fit.length === 1) fit[0].click();
  return fit.length > 0;
}

/** where() -> { screen, dialog }; act: what other keys do, by letter. */
export function startKeys({ where, act }) {
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || $('.broken')) return;
    const { target } = e;
    if (target.matches?.('textarea, select, input:not([type=range])')) return;
    const { screen, dialog } = where();
    const table = screen === 'play' && !dialog;
    const root = dialog ? $('#overlay .sheet') : $('#app .screen');
    const key = e.key.length === 1 ? plain(e.key) || e.key : e.key;
    if (!root) return;
    if (ARROWS[key]) {
      if (target.matches?.('input[type=range]') && ARROWS[key][0]) return; // it's what they set
      e.preventDefault();
      if (table) alongHand(key); else walk(root, key);
      return;
    }
    if (key === 'PageDown' || key === 'PageUp') {
      const scroll = root.querySelector('.scroll');
      if (!scroll) return;
      e.preventDefault();
      scroll.scrollBy({ top: scroll.clientHeight * (key === 'PageDown' ? 0.85 : -0.85), behavior: 'smooth' });
      return;
    }
    if (e.repeat) return;
    if (table) {
      if (key === 'Enter' || key === ' ') {
        if (target.closest?.('button, a')) return; // it sees to itself
        e.preventDefault();
        // Nothing else to answer, or a trick that's been seen. Knocking is never by chance.
        const only = all('.panel .btn:enabled');
        if (only.length === 1 && !only[0].matches('.big')) only[0].click(); else $('.table')?.click();
        return;
      }
      if (/^[0-9]$/.test(key) && number(key)) { e.preventDefault(); return; }
      if (/^[a-z]$/.test(key) && letter(key)) { e.preventDefault(); return; }
      if (key === 's') { $('.asker:not([hidden])')?.click(); return; }
      if (key === 'u') { $('.taken:not([hidden])')?.click(); return; }
    }
    if (act[key]) { e.preventDefault(); act[key](); }
  });
}
