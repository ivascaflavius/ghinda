// screens/setup.js
// Before a game: with whom, how hard and by which rules.

import { T } from '../text.js';
import { getOptions, getSettings, saveOptions, saveSettings } from '../settings.js';
import { KINDS } from '../kinds.js';
import { IDS } from '../ai/characters.js';
import { button, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import { rulesAt } from '../hosts.js';
import { beginAt, placesOf } from '../lockset.js';
import { app } from '../app.js';
import { go, open, render } from '../view.js';
import { openHelp } from '../dialogs/help.js';
import { newGame } from '../flow/starts.js';
import { startTable } from '../flow/table.js';
import { aboutSign, acorn, choices, planks, RULE_SIGNS, setting, signOf } from '../ui/parts.js';

// What's different at somebody's house, to be read and not changed.
function atHost(id, kind, words) {
  const theirs = Object.entries(rulesAt(id, kind.id));
  return part('at-host', h('p', { class: 'label' }, signOf('casa'), T.setup.at(T.people[id].name)), h('p', { class: 'soft' }, T.setup.atNote),
    theirs.length ? h('ul', {}, theirs.map(([name, value]) => h('li', {}, signOf(RULE_SIGNS[name]), h('span', {}, words.rules[name].label, value !== true && [' ', h('b', {}, words.rules[name].values[value])])))) : h('p', {}, T.setup.asUsual));
}
let houseOpen = false;

export default {

  setup: () => {
    const { partner, level } = getSettings();
    const kind = KINDS[app.chosen];
    const words = T.games[app.chosen];
    const options = { ...kind.Rules.DEFAULTS, ...getOptions(app.chosen) };
    const { hosts } = getSettings();
    const seats = kind.seats(options);
    const two = seats === 2;
    const set = (change) => { saveSettings(change); render(); };
    // The order of the choices is the one in the texts.
    const row = (name) => choices(words.rules[name].label, words.rules[name].values, options[name], (id) => {
      saveOptions(app.chosen, { [name]: kind.Rules.OPTIONS[name].find((v) => String(v) === id) });
      render();
    });
    // Yes or no is an acorn in a groove, as in the settings.
    const rule = (name) => {
      const { label, note, values } = words.rules[name];
      const keep = (value) => { saveOptions(app.chosen, { [name]: value }); render(); };
      if (typeof options[name] === 'boolean') return acorn(RULE_SIGNS[name], label, options[name], keep, note);
      return setting(RULE_SIGNS[name], label, planks(values, options[name], (id) => keep(kind.Rules.OPTIONS[name].find((v) => String(v) === id))), note);
    };
    const changed = kind.house.filter((name) => options[name] !== kind.Rules.DEFAULTS[name]);
    // What was chosen, in a line.
    const brief = [...kind.main.filter((name) => name !== 'target').map((name) => words.rules[name].values[options[name]]), T.setup.levels[level],
      kind.main.includes('target') && `${words.rules.target.label.toLowerCase()}: ${words.rules.target.values[options.target]}`.replace(/^(până la|up to):/, '$1'), changed.length > 0 && !hosts && T.setup.changed(changed.length)].filter(Boolean).join(' · ');
    const who = two ? T.setup.against : (kind.solo || seats === 3 ? T.setup.guest : T.setup.partner);
    return part('paper',
      h('h2', {}, words.name),
      part('scroll',
        h('button', { type: 'button', class: 'brief', 'aria-expanded': String(app.choosing), 'aria-label': `${T.setup.change}: ${T.people[partner].name}, ${brief}`, onclick: () => { app.choosing = !app.choosing; render(); } },
          h('img', { src: portrait(partner), alt: '', width: 300, height: 300 }), h('span', {}, h('b', {}, T.people[partner].name), h('small', {}, brief))),
        part('about-it', h('p', { class: 'soft' }, words.about),
        kind.main.includes('players') && row('players'),
        h('div', { class: 'choices later', role: 'group', 'aria-label': who },
          h('p', { class: 'label' }, who),
          part('people', IDS.map((id) => h('button', { type: 'button', class: 'person', 'aria-pressed': String(id === partner), onclick: () => set({ partner: id }) },
            h('img', { src: portrait(id), alt: '', width: 300, height: 300 }),
            h('b', {}, T.people[id].name), h('small', {}, T.people[id].from)))),
          h('p', { class: 'soft' }, [T.people[partner].about, !two && (seats === 3 ? T.setup.otherNote : T.setup.othersNote)].filter(Boolean).join(' ')))),
        part('how-hard',
        part('ways',
          button([h('img', { class: 'face-of', src: portrait('vasile'), alt: '', width: 300, height: 300, draggable: 'false' }), T.lesson.title], () => { app.learning = app.chosen; open('lesson'); }, 'plaque'),
          kind.locks && button([aboutSign('lacat'), h('span', {}, T.locks.title, h('small', {}, ((all) => T.locks.count(Progress.getLocks().done.filter((at) => all.includes(at)).length, all.length))(placesOf(app.chosen))))], () => { app.lockAt = beginAt(app.chosen, Progress.getLocks()); go('locks'); }, 'plaque')),
        part('later rules', setting('raboj/greu', T.setup.level, planks(T.setup.levels, level, (id) => set({ level: id }))),
          kind.main.filter((name) => name !== 'players').map(rule)),
        hosts && kind.house.length > 0 && atHost(partner, kind, words),
        !hosts && kind.house.length > 0 && h('details', { class: 'later', open: houseOpen, ontoggle: (e) => { houseOpen = e.target.open; } }, h('summary', {}, signOf('casa'), h('span', {}, T.setup.house, changed.length > 0 && h('small', {}, T.setup.changed(changed.length)))),
          h('img', { class: 'divider', src: 'images/harta/ornament.webp', alt: '', draggable: 'false' }),
          h('p', { class: 'soft' }, T.setup.houseNote),
          kind.house.map(rule),
          changed.length > 0 && button(signed('home', T.setup.usual), () => { saveOptions(app.chosen, Object.fromEntries(kind.house.map((name) => [name, kind.Rules.DEFAULTS[name]]))); render(); }, 'quiet')),
        button(signed('help', T.help), () => openHelp(app.chosen), 'plaque'))),
      part('row foot', button(signed('back', T.back), () => go('chest'), 'plaque away'),
        app.game && button(signed('play', T.resumeGame), startTable, 'plaque'),
        button(signed('play', app.game ? T.newGame : T.setup.start), newGame, 'red')));
  },
};
