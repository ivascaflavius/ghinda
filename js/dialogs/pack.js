// dialogs/pack.js
// The pack by itself, and one card held close.

import { T } from '../text.js';
import { IDS } from '../ai/characters.js';
import { backImage, button, cardBack, cardFace, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { playSound } from '../audio.js';
import * as Raboj from '../raboj.js';
import { still } from '../ui/motion.js';
import { cutAt, IN_ORDER, SCENES, shuffled, usesOf } from '../pachet.js';
import { gather, viewer } from '../ui/pack.js';
import { isFrench, nameIn } from '../franceze.js';
import { rankOf } from '../deck.js';
import { app } from '../app.js';
import { open, over, render, tabs } from '../view.js';
import { notched, say } from '../tell.js';
import { readUp, shelf, signOf } from '../ui/parts.js';

const packFrench = () => (app.pack.deck ? app.pack.deck === 'franceze' : isFrench());
const packName = (card) => (card === 'popa' ? T.popa : nameIn(T, card, packFrench()));
export const toThePack = (kind = 'plaque small') => button([h('img', { class: 'sign-of', src: 'images/things/cutie.webp', alt: '', draggable: 'false' }), h('span', {}, T.pack.title)], () => over('pack'), kind);

// What's told about the card that's held close.
function aboutCard() {
  const says = T.pack;
  const verso = app.pack.at.startsWith('verso-');
  const [name, text] = verso ? [says.backOf(T.people[app.pack.at.slice(6)].place), null] : packFrench() && app.pack.at !== 'popa' ? says.french.who[app.pack.at] ?? [null, rankOf(app.pack.at) === 'as' ? says.french.as : says.pips] : says.who[app.pack.at] ?? (rankOf(app.pack.at) === '4' ? says.king : [null, says.pips]);
  const uses = !verso && usesOf(app.pack.at);
  const rank = !verso && uses && rankOf(app.pack.at);
  return {
    title: verso ? name : packName(app.pack.at),
    about: part('about-card',
      !verso && name && h('h3', {}, name), text && h('p', {}, text),
      uses && h('dl', { class: 'uses' }, [
        ['cruce', says.points(uses.points)],
        ['septic', rank === '7' ? says.septic.cuts : rank === '8' ? says.septic.eight : uses.septic ? says.septic.point : says.septic.none],
        ['american', says.american[rank] ?? says.american.other],
        ['twentyOne', says.points(uses.twentyOne)],
        ['minti', says.claims(uses.claim)],
        ['popa', says.inPopa[uses.popa]],
      ].map(([id, what]) => [h('dt', {}, says.uses[id]), h('dd', {}, what)]))),
  };
}

export default {
  // The cards by themselves: to look at, to shuffle, and where they come from.
  pack: () => {
    const says = T.pack;
    const lay = (order, how) => { app.pack = { ...app.pack, order }; playSound(how === 'cut' ? 'cut' : 'shuffle'); gather(document.querySelector('.laid-out'), app.pack.order, how); };
    return {
      title: says.title,
      top: tabs(says.title, { carti: 'icons/carti', poveste: 'icons/carte' }, says.leaves, app.pack.leaf, (id) => { app.pack = { ...app.pack, leaf: id }; }),
      body: app.pack.leaf === 'poveste' ? [
        SCENES.map((id) => h('section', { class: 'scene' }, h('img', { src: `images/pachet/${id}.webp`, alt: '', width: 960, height: 640 }), h('h3', {}, says.story[id][0]), h('p', {}, says.story[id][1]))),
        h('p', { class: 'soft' }, says.ours, ' ', says.sources), readUp(() => notched(Raboj.carve('poveste'))),
      ] : [
        shelf(says.which, says.decks, packFrench() ? 'franceze' : 'ardelenesti', (id) => { app.pack = { ...app.pack, deck: id }; playSound('fila'); render(); }),
        part('pack-does', button([signOf('maini/toate'), h('span', {}, says.shuffle)], () => lay(shuffled(app.pack.order, Math.random), 'shuffle'), 'plaque small'),
          button([signOf('setari/taiat'), h('span', {}, says.cut)], () => lay(cutAt(app.pack.order, 6 + Math.floor(Math.random() * 20)), 'cut'), 'plaque small'),
          button([signOf('icons/carti'), h('span', {}, says.sort)], () => { app.pack.down = false; lay([...IN_ORDER], 'sort'); render(); }, 'plaque small'),
          button([signOf('maini/schimb'), h('span', { class: 'either', 'data-other': app.pack.down ? says.down : says.up }, app.pack.down ? says.up : says.down)], () => { app.pack = { ...app.pack, down: !app.pack.down }; playSound('card'); render(); }, 'plaque small')),
        h('p', { class: 'soft' }, says.note, packFrench() && ` ${says.french.note}`),
        h('ul', { class: 'laid-out', 'data-own-pack': true }, app.pack.order.map((card, i) => h('li', { 'data-card': card }, h('button', { type: 'button', class: 'card', 'aria-label': app.pack.down ? says.hidden(i + 1) : packName(card), onclick: () => { app.pack = { ...app.pack, at: card, back: app.pack.down }; playSound('card'); over('one'); } }, app.pack.down ? cardBack() : cardFace(card, '', packFrench()))))),
        h('h3', {}, says.backs),
        h('ul', { class: 'laid-out backs-of' }, IDS.map((id) => h('li', { 'data-card': `verso-${id}` }, h('button', { type: 'button', class: 'card', 'aria-label': says.backOf(T.people[id].place), onclick: () => { app.pack = { ...app.pack, at: `verso-${id}`, back: false }; playSound('card'); over('one'); } }, h('img', { src: backImage(id), alt: '', width: 320, height: 520, draggable: 'false' }))))),
      ],
    };
  },
  one: () => {
    const says = T.pack;
    const verso = app.pack.at.startsWith('verso-');
    const row = verso ? IDS.map((id) => `verso-${id}`) : app.pack.order;
    const next = (step) => row[(row.indexOf(app.pack.at) + step + row.length) % row.length];
    // Only what's told about it is changed: the rest of the page stays as it is.
    const go = (step) => {
      app.pack = { ...app.pack, at: next(step) };
      playSound('card');
      const sheet = document.querySelector('#overlay .sheet.one');
      const { title, about } = aboutCard();
      sheet.querySelector('h2').textContent = title;
      sheet.setAttribute('aria-label', title);
      const place = sheet.querySelector('.about-card');
      place.replaceChildren(...about.childNodes);
      if (!still()) place.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      say(title);
    };
    const { title, about } = aboutCard();
    return {
      title,
      body: [
        viewer({ card: app.pack.at, french: packFrench(), back: verso ? null : `verso-${Progress.currentBack()}`, turned: app.pack.back, says, next, onTurn: (back) => { app.pack.back = back; playSound('card'); }, onStep: go }),
        about,
      ],
      end: [button(signed('box', says.toPack), () => open(null), 'red')],
    };
  },
};
