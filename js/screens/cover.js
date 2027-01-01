// screens/cover.js
// The cover, and what is asked on the first visit.

import { APP_VERSION } from '../version.js';
import { language, T } from '../text.js';
import { getSettings, saveSettings } from '../settings.js';
import { IDS } from '../ai/characters.js';
import { button, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { seasonOf } from '../holidays.js';
import { canGoFull } from '../whole.js';
import { regionMap } from '../ui/region.js';
import * as Updates from '../updates.js';
import { app } from '../app.js';
import { go, open } from '../view.js';
import { openHelp } from '../dialogs/help.js';
import { settle, speak } from '../flow/choices.js';
import { today } from '../flow/saved.js';
import { startTable } from '../flow/table.js';
import { corners, fullToggle, packs } from '../ui/parts.js';

const otherTongue = () => ((other) => h('button', { type: 'button', class: 'tongue', lang: other, 'aria-label': T.setting.languages[other], onclick: () => speak(other) }, other.toUpperCase()))(language === 'ro' ? 'en' : 'ro');

// Only for those who knew it before.
const hasNews = () => { const { news, from } = getSettings(); if (news === T.news.version) return false; if (!from) { saveSettings({ news: T.news.version }); return false; } return true; };
const links = () => part('row to-read',
  button(signed('help', T.help), () => openHelp(app.chosen), 'quiet light'),
  button(signed('settings', T.settings), () => open('settings'), 'quiet light'),
  button(signed('about', T.about), () => open('about'), 'quiet light'),
  Updates.canInstall() && button(signed('install', T.install), () => (Updates.isApple() ? open('install') : Updates.install()), 'quiet light'));
function enter() { go(getSettings().from ? 'chest' : 'origin'); }

export default {
  cover: () => [
    // Past the window, and the light of the lamp: css/cover.css.
    h('div', { class: `window in-${seasonOf(new Date()).name}`, 'aria-hidden': 'true' }, h('i')), h('div', { class: 'flame', 'aria-hidden': 'true' }),
    h('header', { class: 'title' }, h('h1', {}, h('img', { src: 'images/ghinda.webp', alt: '', draggable: 'false' }), T.title),
      part('beneath', part('', h('p', {}, T.tagline),
      // Only here, so an update never interrupts anything.
      part('edition', h('small', {}, T.version(APP_VERSION)), otherTongue(), Updates.updateReady() ? button(signed('talanga', T.update), async () => { if (!await Updates.switchToUpdate()) open('tabs'); }, 'plaque small')
        : hasNews() && button(signed('news', T.news.title), () => open('news'), 'plaque small'))), canGoFull() && fullToggle())),
    part('menu',
      app.game
        ? [h('button', { type: 'button', class: 'btn red goes-on', 'aria-label': `${T.resumeGame}: ${T.games[app.chosen].name}`, onclick: startTable }, h('span', { class: 'with-sign' }, signed('play', T.resumeGame)), h('small', {}, T.games[app.chosen].name)), button(signed('chest', T.chest.title), enter, 'plaque')]
        : h('button', { type: 'button', class: 'btn red big goes-on', 'aria-label': T.deal, onclick: enter }, h('span', { class: 'with-sign' }, signed('play', T.deal)), T.dealMeans && h('small', {}, T.dealMeans)),
      button(((label) => [h('span', { class: 'sheet-of', 'aria-hidden': 'true', 'data-day': Number(today().slice(8)) }, h('img', { src: 'images/things/calendar.webp', alt: '', draggable: 'false' })), label])(Progress.getDays()?.result?.day === today() ? T.daily.done : T.daily.title), () => { app.dailyDay = today(); app.shared = null; open('daily'); }, 'plaque'),
      links()),
  ],

  // Asked once, on the first visit. Settings can change it.
  origin: () => part('paper wide',
    h('h2', {}, T.origin.title),
    part('scroll', h('p', { class: 'soft' }, T.origin.note),
      regionMap(IDS, (id) => ({ picture: `images/places/${id}-mic.webp`, name: T.people[id].place, spoken: T.people[id].place, onclick: () => { settle(id); go('looks'); } })),
      // Whoever is from Oaș or Făgăraș may not know at once which one that is.
      h('ul', { class: 'spans' }, IDS.map((id) => h('li', {}, h('button', { type: 'button', onclick: () => { settle(id); go('looks'); } }, h('b', {}, T.people[id].place), h('span', {}, T.region.spans[id])))))),
    part('row foot', button(signed('elsewhere', T.origin.other), () => { settle('other'); go('looks'); }, 'plaque'))),
  // Then what the cards look like. There's an answer already, so it can be passed
  // by. Whoever was here isn't asked about the signs again at the table.
  looks: () => part('paper wide',
    h('h2', {}, T.looks.title),
    part('scroll', h('p', { class: 'soft' }, T.looks.note), packs(), corners()),
    part('row foot', button(signed('play', T.deal), () => { saveSettings({ seen: [...new Set([...getSettings().seen, 'signs'])] }); go('chest'); }, 'red'))),
};
