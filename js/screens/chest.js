// screens/chest.js
// The chest with the games in its drawers.

import { T } from '../text.js';
import { getRecord } from '../settings.js';
import { DRAWERS } from '../kinds.js';
import { button, cardBack, h, part, prop, signed, stands } from '../dom.js';
import * as Progress from '../progress.js';
import { playSound } from '../audio.js';
import { createRoom } from '../ui/room.js';
import { still } from '../ui/motion.js';
import { app } from '../app.js';
import { go, open } from '../view.js';
import { notched, say } from '../tell.js';
import { openHelp } from '../dialogs/help.js';
import { PRIZE, trophy } from '../flow/parties.js';
import { choose, loadGame } from '../flow/saved.js';
import { newGame } from '../flow/starts.js';
import { startTable } from '../flow/table.js';

// Straight to the table, with whatever was chosen the last time. Only for a
// game that's been played, since the others have to be set up first.
function straightTo(id, sound) {
  const going = !!loadGame(id);
  if (!going && !Object.keys(T.setup.levels).some((level) => getRecord(id, level).played)) return null;
  const label = (going ? T.chest.resume : T.chest.again)(T.games[id].name);
  return h('button', { type: 'button', class: 'again', 'aria-label': label, title: label, onclick: () => { playSound(sound); choose(id); if (app.game) startTable(); else newGame(); } }, h('span', {}));
}
// The box on the chest: its lid goes up first, and then the cards come out.
const cardBox = () => {
  const box = stands('cutie', () => {
    if (box.classList.contains('opened')) return;
    playSound('drawer');
    box.classList.add('opened');
    setTimeout(() => { if (box.isConnected && !app.dialog) open('pack'); }, still() ? 0 : 480);
  });
  box.append(prop('cutie-deschisa', 'below'), prop('cutie-deschisa', 'raised'));
  return box;
};

export default {

  chest: () => [
    (app.room?.leave(), app.room = createRoom({ stool: !loadGame('popa'), onNotch: notched, say, prize: Progress.getBest().wedding >= PRIZE ? trophy(Progress.getBest().wedding) : null })).wall,
    h('button', { type: 'button', class: 'home', 'aria-label': T.chest.cover, title: T.chest.cover, onclick: () => go('cover') }, h('img', { src: 'images/icons/usa.webp', alt: '', width: 105, height: 132 }), h('span', {}, T.back)),
    h('h2', {}, T.chest.title),
    part('furniture', h('img', { class: 'lid', src: 'images/chest/capac.webp', alt: '', width: 1000, height: 104 }),
      // The cat, the bottle with its glass, the jug and the bowl, at even distances.
      part('on-lid', !app.room.catOnStool && app.room.things.cat, app.room.things.prize, part('pours', app.room.things.bottle, app.room.things.glass), app.room.things.jug, cardBox(), app.room.things.bowl),
      part('drawers', DRAWERS.map((id, i) => {
        const going = !!loadGame(id);
        return part(`slot${going ? ' going' : ''}`, h('button', { type: 'button', class: `drawer${going ? ' going' : ''}`, onclick: () => { playSound('drawer'); choose(id); go('setup'); } },
          // One that's in use was left pulled out, with its cards in it.
          going && h('span', { class: 'inside', 'aria-hidden': 'true' }, [0, 1, 2].map(() => cardBack())),
          h('img', { class: 'front', src: `images/chest/sertar-${i + 1}.webp`, alt: '', width: 500, height: 400 }),
          h('span', { class: `plate${T.games[id].name.length > 9 ? ' long' : ''}` }, T.games[id].name),
          going && h('small', { class: 'going' }, T.chest.going)),
          straightTo(id, 'drawer'));
      })),
      h('img', { class: 'feet', src: 'images/chest/picioare.webp', alt: '', width: 1000, height: 132 }),
      // The children's game, on a stool of its own: laid out, or left lying.
      part(`stool${loadGame('popa') ? ' left' : ''}`, h('button', { type: 'button', class: 'sit', 'aria-label': [T.chest.popa, loadGame('popa') && T.chest.going].filter(Boolean).join(', '), onclick: () => { playSound('card'); choose('popa'); go('setup'); } },
        h('img', { class: 'wood', src: 'images/things/scaunel.webp', alt: '', width: 359, height: 380 }),
        h('span', { class: 'lying' }, [0, 1, 2].map(() => cardBack()), h('img', { src: 'images/cards/popa.webp', alt: '', width: 320, height: 520 })),
        h('span', { class: 'plate' }, T.games.popa.name)), straightTo('popa', 'card'), app.room.catOnStool && app.room.things.cat)),
    part('places-to-go', [
      ['harta', T.map.title, () => go('map')],
      ['raboj', T.records.title, () => { app.problem = null; app.leaf = 'records'; open('records'); }],
      ['carte', T.help, () => openHelp(app.chosen)],
      ['cheie', T.settings, () => open('settings')],
    ].map(([sign, label, act]) => button(signed(sign, label), act, 'walnut plain'))),
  ],
};
