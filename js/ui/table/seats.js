// ui/table/seats.js
// The others round the table: their faces, the cards they hold and what they
// say.

import { T } from '../../text.js';
import { cardBack, cardFace, cardName, h, part, suitImage } from '../../dom.js';
import { letterOf } from '../../franceze.js';
import { portrait } from '../../speech.js';
import { rareWords } from '../../lexicon.js';
import { spoken } from '../../tongue.js';
import { still } from '../motion.js';
import { heap, spelt } from './count.js';

export function addSeats(table) {
  const { people, own, places, names, two, kind, onMeant } = table;
  const seats = people.map((id, seat) => {
    if (!id) return null;
    const face = h('img', { class: 'face', src: portrait(id), alt: '', width: 300, height: 300, draggable: 'false' });
    const backs = part('backs');
    const tag = h('span', { class: 'tag' });
    const purse = own ? part('purse') : null;
    const bubble = h('button', { type: 'button', class: 'bubble', hidden: true });
    const el = h('section', { class: `seat ${places[seat]}`, 'aria-label': names[seat] },
      part('portrait', face, h('span', { class: 'dealer', role: 'img', 'aria-label': T.table.deals, title: T.table.deals, hidden: true }, cardBack(), cardBack()), tag),
      part('who', h('p', { class: 'name' }, names[seat]), !own && !two && seat === 2 && h('small', { class: 'mate' }, T.table.mate), purse,
        // Where there's room they're held in a hand.
        part('holds', backs, h('img', { class: 'grip', src: `images/maini/tine-${id}.webp`, alt: '', draggable: 'false' }))), bubble);
    return { el, face, backs, tag, purse, bubble, timer: null };
  });
  const myPack = h('span', { class: 'dealer', role: 'img', 'aria-label': T.table.deals, title: T.table.deals, hidden: true }, cardBack(), cardBack());
  const mine = h('span', { class: 'tag' });

  const leds = people.map((id, seat) => {
    const led = h('span', { class: 'led', role: 'img', hidden: true });
    seats[seat]?.el.querySelector('.portrait').append(led);
    return led;
  });

  function showSeats(view) {
    myPack.hidden = view.dealer !== 0;
    seats.forEach((seat, i) => {
      const said = kind.tag(view, i);
      const tag = seat?.tag ?? mine;
      tag.textContent = said?.text ?? '';
      tag.hidden = !said;
      tag.classList.toggle('high', !!said?.high);
      tag.classList.toggle('word', /\p{L}{3}/u.test(said?.text));
      if (!seat) return;
      seat.el.classList.toggle('turn', view.turn === i && ['bid', 'play'].includes(view.phase));
      seat.el.querySelector('.dealer').hidden = view.dealer !== i;
      seat.purse?.replaceChildren(kind.corn ? heap(kind.purse(view, i)) : '', kind.letters ? spelt(kind.letters(view, i)) : h('b', {}, kind.purse(view, i)));
      const cards = kind.open?.(view, i);
      if (cards) { showOpen(seat, cards); return; }
      if (seat.backs.dataset.now) { seat.backs.replaceChildren(); seat.backs.dataset.now = ''; }
      seat.backs.classList.remove('open');
      const count = view.counts[i];
      while (seat.backs.children.length > count) seat.backs.lastChild.remove();
      while (seat.backs.children.length < count) seat.backs.append(cardBack());
      if (seat.backs.dataset.fan !== String(count)) { seat.backs.dataset.fan = count; [...seat.backs.children].forEach((back, i) => back.style.setProperty('--turn', i - (count - 1) / 2)); }
      seat.backs.dataset.count = count > 4 ? count : '';
      seat.backs.setAttribute('aria-label', T.cardsLeft(count));
    });
  }

  // Somebody's cards on the table, some of them perhaps still face down.
  function showOpen({ backs }, cards) {
    const now = cards.join();
    if (backs.dataset.now === now) return;
    backs.dataset.now = now;
    backs.classList.add('open');
    backs.classList.toggle('many', cards.length > 6);
    backs.setAttribute('role', 'img');
    backs.setAttribute('aria-label', cards.map((card) => (card ? cardName(card) : T.table.faceDown)).join(', '));
    backs.replaceChildren(...cards.map((card) => h('div', { class: 'card' }, card ? cardFace(card, '') : cardBack())));
  }

  // Who played first, and what everybody has to answer: a suit, or in Șeptic a
  // rank. It stays by them until the trick is taken.
  function showLed(plays) {
    const first = kind.led && plays[0];
    const sign = first && kind.led(first.card);
    leds.forEach((el, seat) => {
      const on = !!first && first.seat === seat;
      el.hidden = !on;
      if (!on || el.dataset.now === first.card) return;
      el.dataset.now = first.card;
      el.setAttribute('aria-label', T.table.led(sign.suit ? T.suits[sign.suit] : T.ranks[sign.rank]));
      el.replaceChildren(sign.suit ? suitImage(sign.suit) : letterOf(sign.rank));
    });
    return sign?.suit;
  }

  function quiet(seat) {
    const s = seats[seat];
    clearTimeout(s.timer);
    s.bubble.hidden = true;
    s.face.src = portrait(people[seat]);
  }
  function speak(seat, line, face = 'normal', ms = 3200) {
    const s = seats[seat];
    seats.forEach((other, i) => { if (other && i !== seat && !other.bubble.hidden) quiet(i); });
    clearTimeout(s.timer);
    s.face.src = portrait(people[seat], face);
    // In a language of their own it's told at once what it means.
    const { text, means, hidden, lang } = spoken(people[seat], line);
    const words = means || hidden ? [] : rareWords(text); // these are explained by a tap
    const marked = (what) => what.split(/([a-záéüăâîșț]+)/i).map((bit) => ((found) => (found ? h('u', { title: found[1] }, bit) : bit))(words.find(([w]) => w === bit.toLowerCase())));
    s.bubble.replaceChildren(...(lang ? [h('span', { lang }, text)] : marked(text)), ...(means ? [h('small', { class: 'means' }, means)] : []));
    s.bubble.hidden = false;
    s.bubble.classList.remove('meaning');
    s.bubble.classList.toggle('sealed', !!hidden);
    s.bubble.onclick = () => {
      if (!(words.length || hidden) || s.bubble.classList.contains('meaning')) { quiet(seat); return; }
      s.bubble.classList.add('meaning');
      s.bubble.append(h('small', hidden ? { class: 'means' } : {}, hidden ?? words.map(([w, m]) => `${w} = ${m}`).join(', ')));
      if (hidden) onMeant?.();
      clearTimeout(s.timer);
      s.timer = setTimeout(() => quiet(seat), 6000);
    };
    s.timer = setTimeout(() => quiet(seat), ms + (means || hidden ? 900 : 0));
  }

  const hush = () => seats.forEach((s, i) => { if (s && !s.bubble.hidden) quiet(i); });

  // Only the look on somebody's face.
  function look(seat, face, ms = 2200) {
    const s = seats[seat];
    if (!s || !s.bubble.hidden) return;
    clearTimeout(s.timer);
    s.face.src = portrait(people[seat], face);
    s.timer = setTimeout(() => { s.face.src = portrait(people[seat]); }, ms);
  }
  function drum(seat) { if (!still()) seats[seat]?.face.animate([0, -2, 0, -2, 0, -2, 0].map((y) => ({ translate: `0 ${y}px` })), { duration: 900 }); }

  Object.assign(table, { seats, myPack, leds, mine, drum, speak, quiet, hush, look, showSeats, showLed });
}
