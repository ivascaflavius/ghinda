// dialogs/help.js
// How each game is played, and by which keys.

import { T } from '../text.js';
import { KINDS } from '../kinds.js';
import { button, cardFace, h, part } from '../dom.js';
import { portrait } from '../speech.js';
import { hasKeys } from '../keys.js';
import { app } from '../app.js';
import { open, over, readIn, tabs } from '../view.js';
import { toThePack } from './pack.js';
import { pictured, signOf } from '../ui/parts.js';

let helped = 'cruce'; // the game that the help is about
export function openHelp(id) { helped = id; if (app.dialog) over('help'); else open('help'); }

export default {
  help: () => ({
    title: app.screen === 'play' ? T.games[helped].name : T.help,
    // During a game only its own rules are of use.
    top: app.screen !== 'play' && tabs(T.chest.title, Object.fromEntries(Object.keys(KINDS).map((id) => [id, pictured(id)])), Object.fromEntries(Object.keys(KINDS).map((id) => [id, T.games[id].name])), helped, (id) => { helped = id; }),
    body: [
      T.games[helped].named && h('p', { class: 'soft named' }, T.games[helped].named),
      part('prose', T.games[helped].help.map(({ title, cards, text }) => [
        title && h('h3', {}, title),
        cards && part('samples signs', cards.map((card) => part('card', cardFace(card)))),
        h('p', {}, text),
      ]), h('p', { class: 'soft' }, T.helpWords)),
      part('ways', app.screen !== 'play' && button([h('img', { class: 'face-of', src: portrait('vasile'), alt: '', width: 300, height: 300, draggable: 'false' }), T.lesson.title], () => { app.learning = helped; over('lesson'); }, 'plaque'),
        button([signOf('vorba'), h('span', {}, T.words.title)], () => readIn('lexicon'), 'plaque'),
        toThePack('plaque'),
        hasKeys() && button([signOf('atingere'), h('span', {}, T.keys.title)], () => over('keys'), 'plaque')),
    ],
  }),
  keys: () => ({
    title: T.keys.title,
    body: T.keys.parts.map(({ title, rows }) => [h('h3', {}, title), h('dl', { class: 'keys' }, rows.map(([names, text]) => [h('dt', {}, names.split(' ').map((name) => h('kbd', {}, name))), h('dd', {}, text)]))]),
  }),
};
