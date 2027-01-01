// dialogs/settings.js
// The settings, on three leaves.

import { language, T } from '../text.js';
import { getSettings, saveSettings, showsPoints } from '../settings.js';
import { IDS } from '../ai/characters.js';
import { backImage, h } from '../dom.js';
import * as Progress from '../progress.js';
import { tapsNow } from '../play.js';
import { canGoFull, isFull, setFull } from '../whole.js';
import { canFeel, feel, feels, playSound, updateSound } from '../audio.js';
import * as Raboj from '../raboj.js';
import { setLight } from '../lamp.js';
import { app } from '../app.js';
import { render, tabs } from '../view.js';
import { notched } from '../tell.js';
import { settle, speak } from '../flow/choices.js';
import { explained } from '../flow/saved.js';
import { dress } from '../ui/dress.js';
import { acorn, corners, packs, pictures, planks, setting, signOf } from '../ui/parts.js';

let tab = 'masa'; // of the settings
const volumes = (signs) => Object.entries(T.volumes).map(([id, label], i) => h('label', { class: `volume${getSettings().muted ? ' silent' : ''}` }, signOf(signs[i]), h('span', {}, label), h('div', { class: 'rail', style: `--at: ${getSettings()[id] / 100}` }, h('input', {
  type: 'range', disabled: getSettings().muted, min: 0, max: 100, step: 5, value: getSettings()[id],
  oninput: (e) => { e.target.parentNode.style.setProperty('--at', e.target.value / 100); saveSettings({ [id]: Number(e.target.value) }); updateSound(); },
  onchange: () => { if (id === 'sound') playSound('card'); },
}), h('i'))));

export default {
  settings: () => {
    const s = getSettings();
    const set = (change) => { saveSettings(change); app.play?.redraw(); render(); };
    const some = (sign, label, options, now, pick) => setting(sign, label, planks(options, now, pick));
    const inPairs = (el) => { el.classList.add('pairs'); return el; }; // on a phone
    const nameOf = (id) => T.people[id].place;
    const backs = IDS.filter(Progress.hasBack);
    const places = IDS.filter(Progress.hasPlace);
    return {
      calm: true, // each of these does the same as long as it looks the same
      title: T.settings,
      top: tabs(T.setting.parts, { masa: 'icons/carti', vedere: 'raboj/blide', sunet: 'setari/muzica' }, T.setting.tabs, tab, (id) => { tab = id; }),
      body: [
        ...{ masa: () => [
          h('h3', { class: 'group-of' }, T.setting.groups.joci),
          some('viteza', T.setting.speed, T.setting.speeds, s.speed, (id) => set({ speed: id })),
          some('atingere', T.setting.tap, T.setting.taps, tapsNow(), (id) => set({ taps: id })),
          acorn('maini/ultima', T.setting.throws, s.throws, (on) => set({ throws: on }), T.setting.throwsNote),
          acorn('icons/carti', T.setting.sorts, s.sorts, (on) => set({ sorts: on }), T.setting.sortsNote),
          acorn('taiat', T.setting.ritual, s.ritual, (on) => set({ ritual: on })),
          s.ritual && acorn('maini/trag', T.setting.deals, s.deals, (on) => set({ deals: on }), T.setting.dealsNote),
          h('h3', { class: 'group-of' }, T.setting.groups.ajutor),
          acorn('vorba', T.setting.chibit, s.chibit, (on) => set({ chibit: on }), T.setting.chibitNote),
          acorn('puncte', T.setting.points, showsPoints(app.screen === 'play' ? app.game.level : s.level), (on) => set({ points: on }), T.setting.pointsNote),
          // Asking for the tips again starts them from the beginning.
          acorn('indicii', T.setting.hints, s.hints, (on) => set({ hints: on, seen: [] })),
          some('casa', T.setting.tellRules, T.setting.tellRulesWhen, s.rules, (id) => set({ rules: id })),
          acorn('raboj/licitatie', T.setting.learns, s.learns, (on) => set({ learns: on }), T.setting.learnsNote),
          h('h3', { class: 'group-of' }, T.setting.groups.reguli),
          acorn('casa', T.setting.hosts, s.hosts, (on) => set({ hosts: on }), T.setting.hostsNote),
        ],
        vedere: () => [
          some('vorba', T.setting.language, T.setting.languages, language, (id) => { if (id !== language) speak(id); }),
          h('p', { class: 'soft' }, T.setting.languageNote),
          some('litere', T.setting.letters, T.setting.sizes, s.letters, (id) => set({ letters: id })),
          canGoFull() && acorn('ecran', T.setting.full, isFull(), setFull, T.setting.fullNote),
          some('table/lampa-sus', T.setting.light, T.setting.lights, s.light, (id) => { setLight(id); render(); if (id === 'stinsa') notched(Raboj.carve('lampa')); }),
          acorn('litere', [T.setting.old, ' ', h('b', { class: 'old-letters' }, T.setting.oldWord)], s.old, (on) => set({ old: on })),
          packs(() => app.play?.redraw()),
          h('p', { class: 'soft' }, T.setting.packNote),
          corners(() => app.play?.redraw()),
          pictures('icons/carti', T.setting.cards, Object.entries(T.setting.ages).map(([id, text]) => ({ id, text, src: `images/setari/carti-${id}.webp` })), s.cards, (id) => set({ cards: id })),
          pictures('casa', T.setting.from, [...IDS.map((id) => ({ id, text: nameOf(id), src: `images/places/${id}-mic.webp` })), { id: 'other', text: T.origin.other, cls: 'plain' }], s.from, (id) => { settle(id); render(); }),
          backs.length > 1 && pictures('icons/carti', T.setting.backs, backs.map((id) => ({ id, text: nameOf(id), src: backImage(id), cls: 'back-of' })), Progress.currentBack(), (id) => set({ back: id })),
          places.length > 0 && pictures('casa', T.setting.place, [{ id: 'none', text: T.setting.inside, src: `images/table-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp` }, ...places.map((id) => ({ id, text: nameOf(id), src: `images/places/${id}-mic.webp` }))], Progress.currentPlace() ?? 'none', (id) => { set({ place: id }); dress(); }),
        ],
        sunet: () => [
          // The one for everything goes first, and without it the others have nothing to change.
          acorn('fara', T.audible, !s.muted, (on) => { saveSettings({ muted: !on }); updateSound(); render(); }),
          ...volumes(['efecte', 'muzica', 'icons/talanga']),
          canFeel() && acorn('maini/bat', T.setting.haptics, feels(), (on) => { set({ haptics: on }); feel('pound'); }, T.setting.hapticsNote),
          some('vorba', T.setting.chatter, T.setting.chatters, s.chatter, (id) => set({ chatter: id })),
          inPairs(some('litere', T.setting.tongue, T.setting.tongues, s.tongue, (id) => { if (id !== 'singur') explained(); set({ tongue: id }); })),
          h('p', { class: 'soft' }, T.setting.tongueNote),
        ] }[tab]().filter(Boolean),
      ],
    };
  },
};
