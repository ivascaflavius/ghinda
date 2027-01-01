// dialogs/about.js
// About the game, its versions and the dev mode.

import { APP_MONTH, APP_VERSION } from '../version.js';
import { language, T } from '../text.js';
import { CHANGES } from '../text/changes.js';
import { saveSettings } from '../settings.js';
import { button, h, part, signed } from '../dom.js';
import * as Updates from '../updates.js';
import * as Dev from '../dev.js';
import { still } from '../ui/motion.js';
import { notice } from '../ui/notice.js';
import { app } from '../app.js';
import { open, over, readIn, render } from '../view.js';
import { say } from '../tell.js';
import { toThePack } from './pack.js';
import { aboutSign, acorn, signOf } from '../ui/parts.js';

const PROFILE = 'https://github.com/ivascaflavius';
const REPOSITORY = `${PROFILE}/ghinda`;

// Next to the version: is there a newer one? It's looked for by itself too, but
// only when the game is opened or somebody comes back to the cover.
let looking = null; // null | 'looking' | 'ready' | 'none' | 'failed', or how much of it has come
const switchNow = async () => { if (!await Updates.switchToUpdate()) open('tabs'); };
function newer() {
  if (!Updates.canLook()) return null;
  if (app.shown !== 'about' && typeof looking !== 'number' && looking !== 'looking') looking = null;
  const row = part('row newer');
  const show = () => {
    const ready = looking === 'ready' || Updates.updateReady();
    const busy = !ready && (looking === 'looking' || typeof looking === 'number');
    const told = ready ? T.look.ready : typeof looking === 'number' ? T.look.coming(Math.round(looking * 100)) : looking ? T.look[looking] : '';
    row.replaceChildren(...[
      told && h('p', { class: 'soft', role: 'status' }, told),
      !busy && (ready ? button(signed('talanga', T.update), switchNow, 'plaque small') : button(signed('talanga', T.look.up), look, 'plaque small')),
    ].filter(Boolean));
  };
  const step = (now) => { looking = now; showNewer(); document.querySelector('#overlay .to-history')?.scrollIntoView({ block: 'end' }); };
  const look = async () => { step('looking'); step(await Updates.lookNow(step)); };
  showNewer = show;
  show();
  return row;
}
let showNewer = () => {};

export default {
  about: () => ({
    title: T.about,
    body: [
      h('p', {}, T.author),
      part('links', button([aboutSign('oi', 'harta'), T.region.title], () => readIn('region'), 'plaque small'), button([aboutSign('vorba', 'setari'), T.words.title], () => readIn('lexicon'), 'plaque small'), toThePack(), button([aboutSign('noroc', 'icons'), T.note.title], () => over('note'), 'plaque small'), button([aboutSign('indicii', 'setari'), T.news.title], () => over('news'), 'plaque small'),
        [['indicator', T.profile, PROFILE], ['scule', T.source, REPOSITORY], ['litere-plumb', T.oldFontLink, 'https://www.dafont.com/arhaic-romanesc.font']].map(([sign, label, href]) => h('a', { class: 'btn plaque small', href, target: '_blank', rel: 'noopener' }, aboutSign(sign), label))),
      h('img', { class: 'divider', src: 'images/harta/ornament.webp', alt: '', draggable: 'false' }),
      part('fact', aboutSign('lacat'), h('p', {}, T.privacy)),
      part('fact', aboutSign('pergament'), h('p', {}, T.license)),
      h('h3', {}, T.thanks),
      h('dl', { class: 'credits' }, T.credits.map(([what, whence]) => [h('dt', {}, what), h('dd', {}, whence)])),
      h('p', { class: 'soft', onclick: () => {
        if (!Dev.knock()) return;
        render();
        // Not at once: whoever is still tapping would land on it.
        if (Dev.isDev()) setTimeout(() => document.querySelector('.to-dev')?.scrollIntoView({ block: 'end', behavior: still() ? 'auto' : 'smooth' }), 800);
        notice({ picture: 'images/setari/ecran.webp', title: T.dev.title, text: Dev.isDev() ? T.dev.on : T.dev.off, ms: 1800, reply: true, say });
      } }, T.version(APP_VERSION, APP_MONTH)),
      newer(),
      part('row to-history', button(signed('news', T.history.title), () => over('history'), 'plaque small')),
      Dev.isDev() && part('row to-dev', button(signed('dev', T.dev.title), () => over('dev'), 'plaque small')),
    ],
  }),
  // Not found by accident: see js/dev.js.
  dev: () => ({
    title: T.dev.title,
    body: [
      h('p', {}, T.dev.text),
      Dev.devSwitches(acorn, () => render()),
      part('row', button(signed('restart', T.dev.restart), () => location.reload(), 'plaque small'), button(signed('back', T.dev.stop), () => { Dev.setDev(false); open(null); }, 'plaque small')),
      h('pre', { class: 'report', tabindex: 0 }),
    ],
    end: [button(signed('back', T.close), () => open(null), 'plaque away'), button(signed('news', T.dev.copy), async () => {
      const text = await Dev.report();
      const copied = await navigator.clipboard?.writeText(text).then(() => true, () => false);
      const place = document.querySelector('.report');
      if (place) { place.textContent = text; place.scrollIntoView({ block: 'nearest' }); }
      notice({ picture: 'images/icons/carte.webp', title: T.dev.title, text: copied ? T.dev.copied : T.dev.byHand, ms: 2500, reply: true, say });
    }, 'red')],
  }),
  news: () => ({
    title: T.news.title,
    body: [T.news.parts.map(([sign, title, text]) => part('fact note', signOf(sign), h('div', {}, h('h3', {}, title), h('p', {}, text))))],
    end: [button(signed('back', T.close), () => { saveSettings({ news: T.news.version }); open(null); }, 'plaque away')],
  }),
  // Every version, under the day it came.
  history: () => {
    const days = [...new Set(CHANGES.map(([, day]) => day))];
    return {
      title: T.history.title,
      body: [h('p', { class: 'soft' }, T.history.note), days.map((day) => h('section', { class: 'changes' }, h('h3', {}, T.history.day(day)),
        h('dl', {}, CHANGES.filter(([, date]) => date === day).map(([version, , ro, en]) => [h('dt', {}, version), h('dd', {}, language === 'ro' ? ro : en)]))))],
      end: [button(signed('back', T.close), () => open(null), 'plaque away')],
    };
  },
  note: () => ({
    title: T.note.title,
    body: [
      T.note.parts.map(([sign, title, text]) => part('fact note', aboutSign(sign, ['boabe', 'sticla', 'talmaci'].includes(sign) ? 'raboj' : 'harta'), h('div', {}, h('h3', {}, title), h('p', {}, text)))),
      h('img', { class: 'divider', src: 'images/harta/ornament.webp', alt: '', draggable: 'false' }),
      h('p', {}, T.note.mistake),
      part('row', h('a', { class: 'btn plaque write', href: `${REPOSITORY}/issues`, target: '_blank', rel: 'noopener' }, aboutSign('indicator'), T.note.write)),
    ],
  }),
  install: () => ({ title: T.install, body: [h('p', {}, T.installApple)] }),
  tabs: () => ({ title: T.update, body: [h('p', {}, T.otherTab)] }),
};
