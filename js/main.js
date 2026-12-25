// main.js
// Screens and dialogs. A game itself runs in play.js, the words are in text.js.

import { APP_VERSION } from './version.js';
import { T, language } from './text.js';
import { addRecord, getOptions, getRecord, getSettings, load, save, saveOptions, saveSettings } from './settings.js';
import { DRAWERS, KINDS } from './kinds.js';
import { IDS, LEVELS } from './ai/characters.js';
import { button, cardFace, h, link } from './dom.js';
import { portrait, createSpeech, faceFor } from './speech.js';
import { startPlay, signsOn, tapsNow } from './play.js';
import { preload } from './ui/table.js';
import { backAction, createNavigation } from './navigation.js';
import { keepAwake, preventAccidents, watchTouches } from './phone.js';
import { playSound, setMusic, startAudio, updateSound } from './audio.js';
import * as Updates from './updates.js';

const PROFILE = 'https://github.com/ivascaflavius';
const REPOSITORY = `${PROFILE}/ghinda`;

let screen = 'cover'; // cover | origin | chest | setup | play | end
let dialog = null; // pause | settings | help | about | install | tabs | hint | round
let under = []; // dialogs waiting beneath the one that's open
let shown = null; // the dialog on screen, which only slides in once
let seen = null; // the screen that was drawn last
let opener = null; // what to give the focus back to when the dialogs close
let chosen = Object.hasOwn(KINDS, getSettings().last) ? getSettings().last : 'cruce'; // the drawer that's open
let game = loadGame(chosen);
let play = null; // the running table
let hint = null;
let ending = null;
let mood = null; // what somebody says about the round
const talk = createSpeech();

function placeOf(id) { return id === 'cruce' ? 'game.v1' : `game.${id}.v1`; }

function loadGame(id) {
  const saved = load(placeOf(id));
  const kind = KINDS[id];
  const fine = saved?.state?.game === id && saved.people?.length === kind.seats(saved.state.options) && saved.state.hands?.length === saved.people.length
    && saved.people.slice(1).every((who) => IDS.includes(who)) && Object.hasOwn(LEVELS, saved.level);
  return fine && saved.state.phase !== 'over' ? saved : null;
}

function choose(id) {
  chosen = id;
  saveSettings({ last: id });
  game = loadGame(id);
}

function newGame() {
  const { partner, level } = getSettings();
  const { Rules, seats } = KINDS[chosen];
  const options = { ...Rules.DEFAULTS, ...getOptions(chosen) };
  const [left, right] = IDS.filter((id) => id !== partner).sort(() => Math.random() - 0.5);
  const people = seats(options) === 2 ? [null, partner] : [null, left, partner, right];
  game = { people, level, state: Rules.create(options, Math.floor(Math.random() * 2 ** 32)) };
  save(placeOf(chosen), game);
  startTable();
}

function startTable() {
  play?.stop();
  mood = null;
  preload(KINDS[chosen].deck, game.people.slice(1));
  play = startPlay(game, {
    onChange(state) { game = { ...game, state }; save(placeOf(chosen), state.phase === 'over' ? null : game); },
    onPause: pause,
    onHint(id) { hint = id; open('hint'); },
    onRound(state) {
      const [us, them] = state.summary.change;
      playSound(us === them ? 'chalk' : us > them ? 'good' : 'bad');
      if (!mood || mood.deal !== state.dealNo) mood = { deal: state.dealNo, ...play.afterRound() };
      open('round');
    },
    say,
  });
  go('play');
  play.begin();
}

function finish() {
  const { winner, score } = game.state;
  const won = winner === 0;
  addRecord(chosen, game.level, won);
  const { sides } = play;
  const two = game.people.length === 2;
  ending = { won, score, sides, two, level: game.level, other: two ? T.people[game.people[1]].name : null, lines: game.people.slice(1).map((id, i) => {
    const moment = play.kind.Rules.teamOf(i + 1) === winner ? 'castiga' : 'pierde';
    return { id, face: faceFor(id, moment), line: talk(id, moment, getSettings().chatter) };
  }) };
  play.nextDeal(); // marks it as over
  play.stop();
  play = null;
  game = null;
  mood = null;
  playSound(won ? 'good' : 'bad');
  go('end');
}

const part = (cls, ...children) => h('div', { class: cls }, ...children);
const toggle = (label, on, change) => {
  const el = button(label, change, 'choice');
  el.setAttribute('aria-pressed', String(on));
  return el;
};
const choices = (label, options, chosen, pick) => h('div', { class: 'choices', role: 'group', 'aria-label': label },
  h('p', { class: 'label' }, label),
  part('row', Object.entries(options).map(([id, text]) => toggle(text, String(id) === String(chosen), () => pick(id)))));

const screens = {
  cover: () => [
    h('header', { class: 'title' }, h('h1', {}, T.title), h('p', {}, T.tagline)),
    part('menu',
      game
        ? [button(`${T.resumeGame}: ${T.games[chosen].name}`, startTable, 'red'), button(T.chest.title, enter, 'plaque')]
        : button(T.deal, enter, 'red big'),
      // Only here, so an update never interrupts anything.
      Updates.updateReady() && button(T.update, async () => { if (!await Updates.switchToUpdate()) open('tabs'); }, 'plaque'),
      Updates.canInstall() && button(T.install, () => (Updates.isApple() ? open('install') : Updates.install()), 'plaque'),
      links()),
  ],

  // Asked once, on the first visit. Settings can change it.
  origin: () => part('paper',
    h('h2', {}, T.origin.title),
    part('scroll', h('p', { class: 'soft' }, T.origin.note),
      part('places', IDS.map((id) => h('button', { type: 'button', class: 'place', onclick: () => { settle(id); go('chest'); } },
        h('img', { src: `images/places/${id}-mic.webp`, alt: '', width: 420, height: 220 }), h('b', {}, T.people[id].place))))),
    part('row foot', button(T.origin.other, () => { settle('other'); go('chest'); }, 'plaque'))),

  chest: () => [
    h('h2', {}, T.chest.title),
    part('furniture', h('img', { class: 'lid', src: 'images/chest/capac.webp', alt: '', width: 1000, height: 104 }),
      part('drawers', DRAWERS.map((id, i) => {
        const ready = Object.hasOwn(KINDS, id);
        const going = ready && !!loadGame(id);
        const el = h('button', { type: 'button', class: 'drawer', onclick: () => { playSound('drawer'); choose(id); go('setup'); } },
          h('img', { src: `images/chest/sertar-${i + 1}.webp`, alt: '', width: 460, height: 348 }),
          h('span', { class: `plate${T.games[id].name.length > 9 ? ' long' : ''}` }, T.games[id].name),
          (going || !ready) && h('small', { class: going ? 'going' : '' }, going ? T.chest.going : T.chest.soon));
        el.disabled = !ready;
        return el;
      })),
      h('img', { class: 'feet', src: 'images/chest/picioare.webp', alt: '', width: 1000, height: 132 })),
    links(),
  ],

  setup: () => {
    const { partner, level } = getSettings();
    const kind = KINDS[chosen];
    const words = T.games[chosen];
    const options = { ...kind.Rules.DEFAULTS, ...getOptions(chosen) };
    const two = kind.seats(options) === 2;
    const set = (change) => { saveSettings(change); render(); };
    // The order of the choices is the one in the texts.
    const row = (name) => choices(words.rules[name].label, words.rules[name].values, options[name], (id) => {
      saveOptions(chosen, { [name]: kind.Rules.OPTIONS[name].find((v) => String(v) === id) });
      render();
    });
    const who = two ? T.setup.against : T.setup.partner;
    return part('paper',
      h('h2', {}, words.name),
      part('scroll',
        h('p', { class: 'soft' }, words.about),
        kind.main.includes('players') && row('players'),
        h('div', { class: 'choices', role: 'group', 'aria-label': who },
          h('p', { class: 'label' }, who),
          part('people', IDS.map((id) => h('button', { type: 'button', class: 'person', 'aria-pressed': String(id === partner), onclick: () => { playSound('tap'); set({ partner: id }); } },
            h('img', { src: portrait(id), alt: '', width: 300, height: 300 }),
            h('b', {}, T.people[id].name), h('small', {}, T.people[id].from)))),
          h('p', { class: 'soft' }, [T.people[partner].about, !two && T.setup.othersNote].filter(Boolean).join(' '))),
        choices(T.setup.level, T.setup.levels, level, (id) => set({ level: id })),
        kind.main.filter((name) => name !== 'players').map(row),
        kind.house.length > 0 && h('details', { open: houseOpen, ontoggle: (e) => { houseOpen = e.target.open; } }, h('summary', {}, T.setup.house), kind.house.map(row)),
        button(T.help, () => openHelp(chosen), 'plaque')),
      part('row foot', button(T.back, () => go('chest'), 'quiet'),
        game && button(T.resumeGame, startTable, 'plaque'),
        button(game ? T.newGame : T.setup.start, newGame, 'red')));
  },

  play: () => play.el,

  end: () => part('paper',
    h('h2', {}, ending.won ? T.end.won(!ending.two) : T.end.lost(ending.other)),
    part('scroll',
      h('p', { class: 'final' }, ending.sides.flatMap((name, i) => [h('span', {}, name), h('b', {}, String(ending.score[i]))])),
      h('ul', { class: 'said' }, ending.lines.map(({ id, face, line }) => h('li', {}, h('img', { src: portrait(id, face), alt: '', width: 300, height: 300 }),
        h('p', {}, h('b', {}, T.people[id].name), line && h('span', {}, line))))),
      h('p', { class: 'soft' }, (({ won, played }) => T.end.record(won, played, T.setup.levels[ending.level]))(getRecord(chosen, ending.level)))),
    part('row foot', button(T.end.home, () => go('chest'), 'quiet'), button(T.end.again, newGame, 'red'))),
};
let houseOpen = false;
let helped = 'cruce'; // the game that the help is about

const links = () => part('row',
  button(T.help, () => openHelp(chosen), 'quiet light'),
  button(T.settings, () => open('settings'), 'quiet light'),
  button(T.about, () => open('about'), 'quiet light'));
function openHelp(id) { helped = id; if (dialog) over('help'); else open('help'); }
function enter() { go(getSettings().from ? 'chest' : 'origin'); }
// Somebody from the same place is the first to play with.
function settle(id) { saveSettings({ from: id, ...(IDS.includes(id) ? { partner: id } : {}) }); }

const mute = () => part('row', toggle(T.mute, getSettings().muted, () => { saveSettings({ muted: !getSettings().muted }); updateSound(); render(); }));
const volumes = () => Object.entries(T.volumes).map(([id, label]) => h('label', { class: 'volume' }, h('span', {}, label), h('input', {
  type: 'range', min: 0, max: 100, step: 5, value: getSettings()[id],
  oninput: (e) => { saveSettings({ [id]: Number(e.target.value) }); updateSound(); },
  onchange: () => { if (id === 'sound') playSound('card'); },
})));
const yesNo = { true: T.setting.yes, false: T.setting.no };

const dialogs = {
  pause: () => ({
    title: T.paused,
    body: [
      button(T.help, () => openHelp(chosen), 'plaque'), button(T.settings, () => over('settings'), 'plaque'), mute(),
      h('p', { class: 'soft' }, T.leaveNote, ' ', T.deal_no(game.state.seed)),
    ],
    end: [button(T.leave, () => { play.stop(); play = null; go('chest'); }, 'quiet'), button(T.resume, () => open(null), 'red')],
  }),
  settings: () => {
    const s = getSettings();
    const set = (change) => { saveSettings(change); play?.redraw(); render(); };
    const bool = (label, name, now = s[name], more = {}) => choices(label, yesNo, now, (id) => set({ [name]: id === 'true', ...more }));
    return {
      title: T.settings,
      body: [
        choices(T.setting.speed, T.setting.speeds, s.speed, (id) => set({ speed: id })),
        choices(T.setting.chatter, T.setting.chatters, s.chatter, (id) => set({ chatter: id })),
        bool(T.setting.signs, 'signs', signsOn()),
        choices(T.setting.tap, T.setting.taps, tapsNow(), (id) => set({ taps: id })),
        bool(T.setting.points, 'points'),
        // Asking for the tips again starts them from the beginning.
        choices(T.setting.hints, yesNo, s.hints, (id) => set({ hints: id === 'true', seen: [] })),
        choices(T.setting.from, { ...Object.fromEntries(IDS.map((id) => [id, T.people[id].place])), other: T.origin.other }, s.from, (id) => { settle(id); render(); }),
        ...volumes(), mute(),
      ],
    };
  },
  help: () => ({
    title: T.help,
    body: [
      // During a game only its own rules are of use.
      screen !== 'play' && choices(T.chest.title, Object.fromEntries(Object.keys(KINDS).map((id) => [id, T.games[id].name])), helped, (id) => { helped = id; render(true); }),
      part('prose', T.games[helped].help.map(({ title, cards, text }) => [
        title && h('h3', {}, title),
        cards && part('samples signs', cards.map((card) => part('card', cardFace(card)))),
        h('p', {}, text),
      ]), h('p', { class: 'soft' }, T.helpWords)),
    ],
  }),
  hint: () => ({
    title: T.hints.title,
    body: [h('p', {}, T.hints.tips[hint])],
    end: [button(T.hints.off, () => { saveSettings({ hints: false }); open(null); }, 'quiet'), button(T.hints.ok, () => open(null), 'red')],
  }),
  round: () => {
    const { state } = game;
    const { title, intro, rows, change, note } = play.kind.summary(state, play.names);
    const sign = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
    const line = (label, values, cls) => h('tr', { class: cls }, h('th', { scope: 'row' }, label), values.map((v) => h('td', {}, String(v))));
    const last = state.winner !== null;
    return {
      title,
      body: [
        mood?.line && part('quote', h('img', { src: portrait(mood.id, mood.face), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[mood.id].name), h('span', {}, mood.line))),
        intro && h('p', {}, intro),
        h('table', {},
          h('thead', {}, h('tr', {}, h('td', {}), play.sides.map((name) => h('th', { scope: 'col' }, name)))),
          h('tbody', {},
            rows.filter(Boolean).map(([label, values]) => line(label, values)),
            line(T.round.score, change.map(sign), 'strong'),
            line(T.round.after, state.score, 'chalk'))),
        h('p', { class: 'soft' }, note),
      ],
      end: [button(last ? T.round.end : T.round.next, () => { if (last) finish(); else { closeAll(); play.nextDeal(); } }, 'red')],
    };
  },
  about: () => ({
    title: T.about,
    body: [h('p', {}, T.author), link(T.profile, PROFILE), link(T.source, REPOSITORY), h('p', {}, T.privacy), h('p', {}, T.credits), h('p', {}, T.license), h('p', { class: 'soft' }, T.version(APP_VERSION))],
  }),
  install: () => ({ title: T.install, body: [h('p', {}, T.installApple)] }),
  tabs: () => ({ title: T.update, body: [h('p', {}, T.otherTab)] }),
};

// For screen readers: what changed by itself, or as a result. The element is
// always there and only its text changes, or it wouldn't be read out.
function say(text) { document.getElementById('said').textContent = text; }

// fresh: something else is shown in the same place, so start at its top.
function render(fresh = false) {
  const app = document.getElementById('app');
  const overlay = document.getElementById('overlay');
  const focused = document.activeElement?.textContent;
  if (dialog && !shown) opener = focused;
  const kept = app.querySelector('.scroll')?.scrollTop ?? 0;
  if (screen !== 'play' || seen !== 'play' || !app.contains(play.el)) {
    app.replaceChildren(h('div', { class: `screen ${screen}`, tabindex: -1 }, screens[screen]()));
    if (seen === screen && app.querySelector('.scroll')) app.querySelector('.scroll').scrollTop = kept;
  }
  app.inert = !!dialog;
  if (dialog) {
    // The same dialog drawn again, after a choice: stay where the reader was.
    const place = dialog === shown && !fresh ? overlay.querySelector('.scroll').scrollTop : 0;
    const { title, body = [], end = [button(T.close, () => open(null), 'red')] } = dialogs[dialog]();
    overlay.replaceChildren(h('div', { class: 'backdrop' }, h('div', { class: `sheet ${dialog}${dialog === shown ? ' steady' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', {}, title), h('div', { class: 'scroll' }, body), h('div', { class: 'row foot' }, end))));
    overlay.querySelector('.scroll').scrollTop = place;
  } else overlay.replaceChildren();
  const closed = shown && !dialog;
  const same = screen === seen;
  shown = dialog;
  seen = screen;
  // Redrawing replaces the button that was just used, so hand the focus on.
  const buttons = [...(dialog ? overlay : app).querySelectorAll('button, a')];
  const wanted = closed ? opener : focused;
  const next = (same || dialog) && wanted && buttons.find((b) => b.textContent === wanted);
  (next || (dialog ? buttons.at(-1) : document.querySelector('.screen'))).focus({ preventScroll: true });
  keepAwake(screen === 'play' && !dialog ? 5 : 0);
  setMusic(screen === 'play');
  navigation.refresh();
}

function go(next) { screen = next; dialog = null; under = []; render(); }
// Closing goes back to the dialog beneath, if there was one.
function open(next) {
  dialog = next ?? under.pop() ?? null;
  if (dialog) play?.pause();
  render();
  if (!dialog) play?.resume();
}
function closeAll() { under = []; dialog = null; render(); play?.free(); }
function over(next) { under.push(dialog); dialog = next; render(); }
function pause() {
  if (screen !== 'play' || dialog === 'pause' || (dialog && dialog !== 'round')) return;
  if (dialog) over('pause'); else open('pause');
}

const navigation = createNavigation({
  where: () => ({ screen, dialog }),
  act: (action) => {
    if (action === 'pause') pause();
    else if (action === 'cover' || action === 'chest') go(action);
    else open(null);
  },
});

document.documentElement.lang = language;
document.documentElement.dataset.version = APP_VERSION; // for errors.js
window.addEventListener('app-broken', () => { play?.stop(); keepAwake(0); setMusic(false); });
preventAccidents();
watchTouches();
startAudio();
// Not on 'blur', which also fires for a select, the developer tools or a
// click on another window.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!dialog) pause(); } else if (screen === 'cover') Updates.lookForUpdate();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (dialog && dialog !== 'round') open(null); else if (screen === 'play') pause(); else if (screen !== 'cover') go(backAction({ screen, dialog: null }));
});
window.addEventListener('resize', () => play?.redraw());
Updates.startUpdates(() => { if (screen === 'cover' && !dialog) render(); });
render();
