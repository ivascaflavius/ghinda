// ui/table/panel.js
// The buttons: what can be said or asked, and what can be done with the pack.

import { T } from '../../text.js';
import { button, cardBack, cardFace, cardName, corn, h, part, suitImage } from '../../dom.js';
import { same } from '../../lesson.js';

// A hand doing what the button says, over the words.
const handed = (sign, label) => [h('img', { class: 'hand-of', src: `images/${sign.includes('/') ? sign : `maini/${sign}`}.webp`, alt: '', draggable: 'false' }), h('span', {}, label)];

export function addPanel(table) {
  const { pile, onAsk, onBack, kind, onMove, names, deckEl } = table;
  const panel = part('panel');
  const actions = part('actions');
  const stock = part('stock', pile, actions);
  // Somebody looking on, who may be asked what they would do.
  const asker = h('button', { type: 'button', class: 'asker', 'aria-label': T.chibit.ask, title: T.chibit.ask, hidden: true, onclick: () => onAsk() }, h('img', { src: 'images/setari/vorba.webp', alt: '', draggable: 'false' }));
  // For a moment, on the easiest level.
  const back = h('button', { type: 'button', class: 'take-back', hidden: true, onclick: () => onBack() }, h('img', { src: 'images/maini/iau.webp', alt: '', draggable: 'false' }), T.table.takeBack);
  const steps = new WeakMap(); // button -> the move it makes

  function showStock(view, busy, dealing) {
    const now = !dealing && kind.pile?.(view);
    stock.hidden = !now;
    if (!now) return;
    const { count, up, closed } = now;
    pile.classList.toggle('empty', !count);
    pile.setAttribute('role', 'img');
    pile.setAttribute('aria-label', [T.table.pack(count), up && count && !closed && cardName(up)].filter(Boolean).join('. '));
    pile.replaceChildren(...(count ? [
      up && !closed && h('div', { class: 'card up' }, cardFace(up, '')),
      (count > 1 || !up || closed) && h('div', { class: 'card pack' }, cardBack()),
      closed ? h('b', { class: 'closed' }, T.table.closed) : h('b', { class: 'count' }, String(count)),
    ] : []).filter(Boolean));
    const can = (!busy && view.turn === 0 && view.phase === 'play' && kind.actions?.(view)) || [];
    // The pack can be touched too, to draw from it or to close it.
    const useful = can.find(({ move }) => ['draw', 'close'].includes(move.type));
    pile.classList.toggle('useful', !!useful);
    pile.title = useful?.label ?? '';
    pile.onclick = useful?.move.type === 'draw' ? () => onMove(useful.move) : null;
    const labels = can.map((a) => a.label).join();
    if (actions.dataset.now === labels) return;
    actions.dataset.now = labels;
    actions.replaceChildren(...can.map(({ label, move, sign }) => { const b = button(handed(sign, label), () => onMove(move), 'plaque small handed'); steps.set(b, move); return b; }));
  }

  function showPanel(view, busy) {
    const mineNow = (view.turn === 0 && ['bid', 'bet', 'play'].includes(view.phase)) || (kind.solo && view.phase === 'summary') || kind.watching?.(view) || (kind.live && ['play', 'knock'].includes(view.phase));
    const now = !busy && mineNow ? kind.panel(view, names) : null;
    panel.hidden = !now;
    if (!now) { panel.replaceChildren(); panel.dataset.now = ''; return; }
    // Drawing it again would lose the button somebody is on.
    const key = JSON.stringify([now.title, now.buttons.map((b) => [b.label, b.disabled, b.note, b.left])]);
    if (panel.dataset.now === key) return;
    panel.dataset.now = key;
    panel.classList.toggle('wide', !!now.wide);
    panel.replaceChildren(...[now.title && h('p', {}, now.title), now.note && h('p', { class: 'aside' }, now.note), part('row', now.buttons.map(({ label, move, kind: look = 'plaque', disabled, suit, card, note, sign, corn: worth, left }) => {
      // With a picture it stands on its words, as a tile.
      const picture = suit ? suitImage(suit) : card && h('span', { class: 'bit' }, part('card', cardFace(card, '')));
      const b = button(picture ? [picture, h('span', {}, label)] : sign ? handed(sign, label) : label, () => onMove(move), picture ? `${look} tile` : sign ? `${look} handed` : look);
      if (worth) b.append(h('small', {}, String(worth), corn()));
      if (left !== undefined) b.append(h('small', { class: 'may-be', 'aria-hidden': 'true' }, `×${left}`));
      if (note) b.append(h('small', { class: 'note' }, note));
      b.disabled = !!disabled;
      steps.set(b, move);
      return b;
    }))].filter(Boolean));
  }

  const offerBack = (on) => { back.hidden = !on; table.status.hidden = on; };

  // The pack from the side, to be cut wherever it's touched.
  function edge(size, cut) {
    const strip = h('div', { class: 'edge', 'aria-hidden': 'true' }, Array.from({ length: size }, () => cardBack()));
    const at = (e) => { const box = strip.getBoundingClientRect(); return Math.max(3, Math.min(size - 3, Math.round((e.clientX - box.left) / box.width * size))); };
    const mark = (n) => [...strip.children].forEach((c, i) => c.classList.toggle('up', n !== null && i < n));
    strip.onpointermove = (e) => mark(at(e));
    strip.onpointerleave = () => mark(null);
    strip.onpointerdown = (e) => { strip.setPointerCapture(e.pointerId); mark(at(e)); };
    strip.onpointerup = (e) => cut(at(e));
    return strip;
  }
  // A question that isn't part of the game's own rules.
  function ask(question) {
    panel.hidden = !question;
    table.knock = question?.knock ?? null;
    deckEl.classList.toggle('waits', !!table.knock);
    panel.classList.remove('wide');
    panel.dataset.now = question ? 'ask' : '';
    panel.replaceChildren(...(question ? [h('p', {}, question.title), question.cut && edge(question.size, question.cut), part('row', question.buttons.map(({ label, act, sign }) => button(handed(sign, label), act, 'plaque handed')))].filter(Boolean) : []));
  }

  // What has to be done in a lesson: a card, or one of the buttons.
  function point(move) {
    table.advise(move?.card ?? null);
    table.el.querySelectorAll('.panel .btn, .actions .btn').forEach((b) => b.classList.toggle('advised', !!move && !move.card && same(steps.get(b) ?? {}, move)));
  }

  Object.assign(table, { stock, panel, back, asker, offerBack, ask, point, showStock, showPanel });
}
