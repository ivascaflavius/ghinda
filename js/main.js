// main.js
// Screens and dialogs. A game itself runs in play.js, the words are in text.js.

import { APP_VERSION } from './version.js';
import { T, language } from './text.js';
import { addRecord, getRecord, getSettings, load, save, saveSettings } from './settings.js';
import { create, DEFAULTS, OPTIONS } from './games/cruce.js';
import { IDS, LEVELS } from './ai/characters.js';
import { DECK_24, SUITS } from './deck.js';
import { button, cardFace, h, link } from './dom.js';
import { portrait, createSpeech, faceFor } from './speech.js';
import { startPlay, signsOn, tapsNow } from './play.js';
import { preload } from './ui/table.js';
import { createNavigation } from './navigation.js';
import { keepAwake, preventAccidents, watchTouches } from './phone.js';
import { playSound, setMusic, startAudio, updateSound } from './audio.js';
import * as Updates from './updates.js';

const PROFILE = 'https://github.com/ivascaflavius';
const REPOSITORY = `${PROFILE}/ghinda`;
const SAVED = 'game.v1';

let screen = 'cover'; // cover | setup | play | end
let dialog = null; // pause | settings | help | about | install | tabs | hint | round
let under = []; // dialogs waiting beneath the one that's open
let shown = null; // the dialog on screen, which only slides in once
let seen = null; // the screen that was drawn last
let opener = null; // what to give the focus back to when the dialogs close
let game = loadGame();
let play = null; // the running table
let hint = null;
let ending = null;
let mood = null; // what somebody says about the round
const talk = createSpeech();

function loadGame() {
  const saved = load(SAVED);
  const fine = saved?.state?.game === 'cruce' && saved.state.hands?.length === 4 && saved.people?.length === 4
    && saved.people.slice(1).every((id) => IDS.includes(id)) && Object.hasOwn(LEVELS, saved.level);
  return fine && saved.state.phase !== 'over' ? saved : null;
}

function newGame() {
  const { partner, level, options } = getSettings();
  const [left, right] = IDS.filter((id) => id !== partner).sort(() => Math.random() - 0.5);
  game = { people: [null, left, partner, right], level, state: create({ ...DEFAULTS, ...options }, Math.floor(Math.random() * 2 ** 32)) };
  save(SAVED, game);
  startTable();
}

function startTable() {
  play?.stop();
  preload(game.people.slice(1));
  play = startPlay(game, {
    onChange(state) { game = { ...game, state }; save(SAVED, state.phase === 'over' ? null : game); },
    onPause: pause,
    onHint(id) { hint = id; open('hint'); },
    onRound(state) {
      const ours = state.summary.change[0] > state.summary.change[1];
      playSound(ours ? 'good' : 'bad');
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
  addRecord('cruce', game.level, won);
  ending = { won, score, level: game.level, lines: game.people.slice(1).map((id, i) => {
    const moment = (i + 1) % 2 === winner ? 'castiga' : 'pierde';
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
        ? [button(T.resumeGame, startTable, 'red'), button(T.newGame, () => go('setup'), 'plaque')]
        : button(T.deal, () => go('setup'), 'red big'),
      // Only here, so an update never interrupts anything.
      Updates.updateReady() && button(T.update, async () => { if (!await Updates.switchToUpdate()) open('tabs'); }, 'plaque'),
      Updates.canInstall() && button(T.install, () => (Updates.isApple() ? open('install') : Updates.install()), 'plaque'),
      part('row',
        button(T.help, () => open('help'), 'quiet light'),
        button(T.settings, () => open('settings'), 'quiet light'),
        button(T.about, () => open('about'), 'quiet light'))),
  ],

  setup: () => {
    const { partner, level, options } = getSettings();
    const now = { ...DEFAULTS, ...options };
    const set = (change) => { saveSettings(change); render(); };
    const typed = (name, id) => OPTIONS[name].find((v) => String(v) === id);
    return part('paper',
      h('h2', {}, T.setup.title),
      part('scroll',
        h('div', { class: 'choices', role: 'group', 'aria-label': T.setup.partner },
          h('p', { class: 'label' }, T.setup.partner),
          part('people', IDS.map((id) => {
            const el = h('button', { type: 'button', class: 'person', 'aria-pressed': String(id === partner), onclick: () => { playSound('tap'); set({ partner: id }); } },
              h('img', { src: portrait(id), alt: '', width: 300, height: 300 }),
              h('b', {}, T.people[id].name), h('small', {}, T.people[id].from));
            return el;
          })),
          h('p', { class: 'soft' }, `${T.people[partner].about} ${T.setup.partnerNote}`)),
        choices(T.setup.level, T.setup.levels, level, (id) => set({ level: id })),
        choices(T.setup.target, Object.fromEntries(OPTIONS.target.map((n) => [n, String(n)])), now.target, (id) => set({ options: { ...options, target: Number(id) } })),
        h('details', { open: houseOpen, ontoggle: (e) => { houseOpen = e.target.open; } }, h('summary', {}, T.setup.house),
          Object.entries(T.rules).map(([name, rule]) => choices(rule.label, rule.values, now[name], (id) => set({ options: { ...options, [name]: typed(name, id) } }))))),
      part('row foot', button(T.back, () => go('cover'), 'quiet'), button(T.setup.start, newGame, 'red')));
  },

  play: () => play.el,

  end: () => part('paper',
    h('h2', {}, ending.won ? T.end.won : T.end.lost),
    part('scroll',
      h('p', { class: 'final' }, h('span', {}, T.we), h('b', {}, String(ending.score[0])), h('span', {}, T.they), h('b', {}, String(ending.score[1]))),
      h('ul', { class: 'said' }, ending.lines.map(({ id, face, line }) => h('li', {}, h('img', { src: portrait(id, face), alt: '', width: 300, height: 300 }),
        h('p', {}, h('b', {}, T.people[id].name), line && h('span', {}, line))))),
      h('p', { class: 'soft' }, (({ won, played }) => T.end.record(won, played, T.setup.levels[ending.level]))(getRecord('cruce', ending.level)))),
    part('row foot', button(T.end.home, () => go('cover'), 'quiet'), button(T.end.again, newGame, 'red'))),
};
let houseOpen = false;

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
      button(T.help, () => over('help'), 'plaque'), button(T.settings, () => over('settings'), 'plaque'), mute(),
      h('p', { class: 'soft' }, T.leaveNote, ' ', T.deal_no(game.state.seed)),
    ],
    end: [button(T.leave, () => { play.stop(); play = null; go('cover'); }, 'quiet'), button(T.resume, () => open(null), 'red')],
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
        ...volumes(), mute(),
      ],
    };
  },
  help: () => {
    const { goal, words, ...rest } = T.helpText;
    const show = (...cards) => part('samples signs', cards.map((card) => part('card', cardFace(card))));
    return {
      title: T.help,
      body: [part('prose',
        h('p', {}, goal),
        h('h3', {}, rest.orderTitle), show(...DECK_24.slice(0, 6)), h('p', {}, rest.order),
        h('h3', {}, rest.bidTitle), h('p', {}, rest.bid),
        h('h3', {}, rest.playTitle), h('p', {}, rest.play),
        h('h3', {}, rest.callTitle), show(`${SUITS[2]}-4`, `${SUITS[2]}-3`), h('p', {}, rest.call),
        h('h3', {}, rest.scoreTitle), h('p', {}, rest.score),
        h('p', { class: 'soft' }, words))],
    };
  },
  hint: () => ({
    title: T.hints.title,
    body: [h('p', {}, T.hints[hint])],
    end: [button(T.hints.off, () => { saveSettings({ hints: false }); open(null); }, 'quiet'), button(T.hints.ok, () => open(null), 'red')],
  }),
  round: () => {
    const { state } = game;
    const { points, change, team, bid, kept } = state.summary;
    const calls = [0, 1].map((t) => state.calls.filter((c) => c.seat % 2 === t).reduce((sum, c) => sum + c.points, 0));
    const sign = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
    const line = (label, values, cls) => h('tr', { class: cls }, h('th', { scope: 'row' }, label), values.map((v) => h('td', {}, String(v))));
    const over = state.winner !== null;
    return {
      title: T.round.title(kept, team === 0),
      body: [
        mood?.line && part('quote', h('img', { src: portrait(mood.id, mood.face), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[mood.id].name), h('span', {}, mood.line))),
        h('p', {}, state.bidder === 0 ? T.round.myBid(bid) : T.round.bid(play.names[state.bidder], bid)),
        h('table', {},
          h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, T.we), h('th', { scope: 'col' }, T.they))),
          h('tbody', {},
            line(T.round.cards, points.map((p, i) => p - calls[i])),
            calls.some(Boolean) && line(T.round.calls, calls),
            calls.some(Boolean) && line(T.round.total, points),
            line(T.round.score, change.map(sign), 'strong'),
            line(T.round.after, state.score, 'chalk'))),
        h('p', { class: 'soft' }, T.round.note),
      ],
      end: [button(over ? T.round.end : T.round.next, () => { if (over) finish(); else { closeAll(); play.nextDeal(); } }, 'red')],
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

function render() {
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
    const place = dialog === shown ? overlay.querySelector('.scroll').scrollTop : 0;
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
    else if (action === 'home') go('cover');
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
  if (dialog && dialog !== 'round') open(null); else if (screen === 'play') pause(); else if (screen !== 'cover') go('cover');
});
window.addEventListener('resize', () => play?.redraw());
Updates.startUpdates(() => { if (screen === 'cover' && !dialog) render(); });
render();
