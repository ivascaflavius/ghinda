// dialogs/museum.js
// The map, the places on it, the year and the words.

import { T } from '../text.js';
import { getSettings, saveSettings } from '../settings.js';
import { IDS } from '../ai/characters.js';
import { backImage, button, cardFace, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import * as Lexicon from '../lexicon.js';
import { regionMap } from '../ui/region.js';
import * as Raboj from '../raboj.js';
import { feastOf, FEASTS, seasonOf } from '../holidays.js';
import { nameIn } from '../franceze.js';
import { app } from '../app.js';
import { dialogs, go, open, over, readIn, render, tabs } from '../view.js';
import { notched } from '../tell.js';
import { toThePack } from './pack.js';
import { ORDER } from '../flow/saved.js';
import { isWide, readUp, shelf } from '../ui/parts.js';

let toured = 'toate'; // what's shown in Locuri și oameni: a place, all of them, or the year
let group = 'oameni'; // of the words in the lexicon

const exhibits = ({ parts }, id, textOf) => Object.entries(parts).map(([what, title]) => textOf(what) && h('section', { class: 'exhibit' },
  h('img', { src: `images/muzeu/${what}-${id}.webp`, alt: '', loading: 'lazy' }), h('div', {}, h('h4', {}, title), h('p', {}, textOf(what)))));

// One place, as in a small museum.
const tour = (id) => part('tour',
  h('section', { class: 'telling' }, h('img', { src: `images/obiceiuri/${id}.webp`, alt: T.region.scenes[id], width: 460, height: 440 }), h('h3', {}, T.people[id].place), h('p', {}, T.region.places[id])),
  h('section', { class: 'telling' }, h('h4', {}, T.region.grai), h('p', {}, T.region.speech[id])),
  exhibits(T.region, id, (what) => T.region[what][id]),
  h('section', { class: 'lands' }, h('h4', {}, T.region.landsTitle),
    h('ul', {}, T.region.lands[id].map(([name, text, picture]) => h('li', {}, picture && h('img', { src: `images/tari/${picture}.webp`, alt: '', width: 320, height: 311, loading: 'lazy' }), h('p', {}, h('b', {}, name), text))))),
  // Hans's own people have a part to themselves, with what they wore and baked.
  id === 'hans' ? [
    h('section', { class: 'telling' }, h('img', { src: 'images/obiceiuri/sasi.webp', alt: T.region.saxons.scene, width: 460, height: 436, loading: 'lazy' }), h('h4', {}, T.region.saxons.title), h('p', {}, T.region.saxons.text)),
    exhibits(T.region, 'sasi', (what) => T.region.saxons[what]),
  ] : h('section', { class: 'telling' }, h('h4', {}, T.region.othersTitle), h('p', {}, T.region.others[id])),
  readUp(() => notched(Raboj.readAbout(id))));

// What the year brings, the feast that's on first.
const year = () => {
  const now = feastOf(new Date());
  const picture = { pasti: 'table/oua', craciun: 'table/cozonac' };
  const row = (id) => { const [name, when, text] = T.calendar.feasts[id]; return h('li', { class: id === now ? 'now' : '' }, h('img', { src: `images/${picture[id] ?? `calendar/${id}`}.webp`, alt: '', loading: 'lazy' }), h('p', {}, h('b', {}, name), h('small', {}, id === now ? `${T.calendar.now}, ${when}` : when), text)); };
  return [h('h3', {}, T.calendar.title), h('p', { class: 'soft' }, T.calendar.intro), h('ul', { class: 'year' }, now && row(now), Object.keys(FEASTS).filter((id) => id !== now).map(row))];
};
function besideMap() {
  app.visited ??= getSettings().partner;
  const { title, body, end } = dialogs.visit();
  return h('aside', { class: 'beside' }, h('h3', {}, title), body, end.at(-1));
}

export default {
  // Over the chest, so it's there at once and so is the chest when it's put away.
  map: () => {
    const top = tabs(T.map.title, { map: 'icons/harta', region: 'harta/biserica', lexicon: 'setari/vorba' }, T.map.leaves, app.atlas, (id) => { app.atlas = id; });
    if (app.atlas !== 'map') { const { leaves: [label, , names, now, pick], body } = dialogs[app.atlas](); return { title: T.map.leaves[app.atlas], top, body: [shelf(label, names, now, (id) => { pick(id); render(true); }), body] }; }
    const left = Progress.placesLeft();
    const party = Progress.getFair();
    const on = party && party.at < ORDER.length;
    const fair = button(signed(left ? 'locks' : 'fair', left ? T.map.fairLocked(left) : on ? T.map.fairOn(party.at + 1) : T.map.fair), () => go('targ'), 'red');
    fair.disabled = left > 0;
    return {
      calm: true, // the map stays while another place is told about beside it
      title: T.map.title,
      top,
      body: [
        h('p', { class: 'soft' }, T.map.note),
        regionMap(IDS, (id) => {
          const wins = Progress.winsWith(id);
          const { place, name } = T.people[id];
          return { picture: portrait(id), name: place, wins: Math.min(wins, Progress.NEEDED), of: Progress.NEEDED, won: Progress.hasPlace(id), fresh: app.spread === id, spoken: `${place}, ${name}, ${T.map.winsSpoken(wins)}`, onclick: () => { app.visited = id; if (isWide()) { render(); } else over('visit'); } };
        }),
        isWide() && besideMap(),
      ].map((one) => { app.spread = null; return one; }),
      end: [button(signed('back', T.close), () => open(null), 'plaque away'), fair],
    };
  },
  story: () => ({
    title: T.stories[app.visited].title,
    body: [
      part('sight', h('img', { src: `images/places/${app.visited}-mic.webp`, alt: '', width: 420, height: 220 }), h('img', { class: 'host', src: portrait(app.visited, 'vesel'), alt: '', width: 300, height: 300 })),
      part('prose', T.stories[app.visited].text.map((text) => h('p', {}, text)), h('p', { class: 'soft' }, T.stories.told(T.people[app.visited].name))),
    ],
  }),
  // Only as a leaf of the map.
  region: () => ({
    title: T.region.title,
    leaves: [T.region.pick, null, { toate: T.region.all, ...Object.fromEntries(IDS.map((id) => [id, T.people[id].place])), an: T.region.year }, toured, (id) => { toured = id; }],
    body: toured === 'an' ? year() : [
      toured === 'toate' ? [
        T.region.intro.map((text) => h('p', { class: 'telling' }, text)),
        h('img', { class: 'divider', src: 'images/harta/ornament.webp', alt: '', draggable: 'false' }),
        h('section', { class: 'telling' }, h('h3', {}, T.region.cards), part('samples', ['rosu-as', 'duba-as', 'verde-as', 'ghinda-as', 'ghinda-3'].map((card) => part('card', cardFace(card, nameIn(T, card, false), false)))), h('p', {}, T.region.aboutCards), part('row to-pack', toThePack())),
      ] : tour(toured),
    ],
  }),
  lexicon: () => {
    const heard = Lexicon.heard();
    const from = (text) => text && h('small', {}, text);
    return {
      title: T.words.title,
      leaves: [T.words.title, { oameni: 'setari/vorba', carti: 'icons/carti', sat: 'setari/casa' }, T.words.groups, group, (id) => { group = id; }],
      body: [
        group === 'oameni' && [h('p', { class: 'soft' }, T.words.intro), h('p', { class: 'label' }, T.words.count(Lexicon.countHeard(), T.words.people.length))],
        h('ul', { class: 'wordlist' }, (group === 'oameni' ? T.words.people : group === 'carti' ? T.words.cards : T.words.village).map(({ word, means, from: whence }) => {
          if (group !== 'oameni') return h('li', {}, h('p', {}, h('b', {}, word), means, from(whence)));
          // Whoever said it, or who might.
          const [id, line] = heard[word] ?? [Lexicon.saidBy(word)[0][0]];
          return h('li', { class: line ? 'heard' : '' }, h('img', { src: portrait(id), alt: line ? T.words.heard(T.people[id].name) : '', width: 300, height: 300, loading: 'lazy' }),
            h('p', {}, h('b', {}, word), means, from(whence), line && h('q', {}, line)));
        })),
      ],
    };
  },
  visit: () => {
    const id = app.visited;
    const wins = Progress.winsWith(id);
    const { name, about, place } = T.people[id];
    const set = (change) => { saveSettings(change); render(); };
    const used = (on) => (on ? ` (${T.map.used})` : '');
    return {
      title: place,
      body: [
        part(`sight${seasonOf(new Date()).snow ? ' snowing' : ''}`, h('img', { src: `images/places/${id}-mic.webp`, alt: '', width: 420, height: 220 }), h('img', { class: 'host', src: portrait(id), alt: '', width: 300, height: 300 }), h('img', { class: 'verso', src: backImage(id), alt: '', width: 320, height: 520 })),
        h('p', {}, T.region.places[id]),
        button(signed('carte', T.region.more), () => { toured = id; readIn('region'); }, 'plaque'),
        h('p', {}, h('b', {}, name), `. ${about}`),
        h('p', { class: 'soft' }, Progress.hasPlace(id) ? T.map.yours : [Progress.hasBack(id) && `${T.map.onlyBack} `, T.map.locked(Progress.NEEDED - wins, name)].filter(Boolean).join('')),
        Progress.hasPlace(id) && button(signed('carte', T.stories.of(name)), () => over('story'), 'plaque'),
        Progress.hasBack(id) && button(signed('play', T.map.back + used(Progress.currentBack() === id)), () => set({ back: id }), 'plaque'),
        Progress.hasPlace(id) && (Progress.currentPlace() === id ? button(signed('home', T.map.inside), () => set({ place: null }), 'plaque') : button(signed('stool', T.map.table), () => set({ place: id }), 'plaque')),
      ],
      end: [button(signed('back', T.close), () => open(null), 'plaque away'), button(signed('play', T.map.playHere), () => { saveSettings({ partner: id }); go('chest'); }, 'red')],
    };
  },
};
