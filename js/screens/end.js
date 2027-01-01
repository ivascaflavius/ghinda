// screens/end.js
// The table itself, and the page after a game.

import { T } from '../text.js';
import { getRecord } from '../settings.js';
import { backImage, button, corn, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import { playSound } from '../audio.js';
import { app } from '../app.js';
import { go, open, render } from '../view.js';
import { PARTIES, PRIZE, trophy } from '../flow/parties.js';
import { sendDaily, sendGame } from '../flow/sending.js';
import { ahead } from '../flow/ahead.js';
import { newGame, playDaily, revenge, SIT_DOWN } from '../flow/starts.js';
import { framed } from '../ui/paper.js';
import { inTongue, signOf } from '../ui/parts.js';
import { stickOf } from '../ui/stick.js';
import { hansAtEnd, pathSlate } from '../ui/told.js';

export default {

  play: () => app.play.el,

  end: () => {
    const { party, won, notches = [] } = app.ending;
    const first = app.seen !== 'end'; // what moves, moves once
    const cutting = app.ending.cutting;
    app.ending.cutting = false;
    const way = !party && app.ending.again && ahead(app.ending.again.guest);
    const words = party && PARTIES[party].words;
    const now = party && PARTIES[party].get();
    const done = party && now.at >= PARTIES[party].order().length;
    return framed(`for-end${done ? ' feast' : won ? ' won' : ' lost'}${first ? ' at-first' : ''}`, done ? 'feast' : app.ending.won ? 'won' : 'lost', part('paper',
      won && first && part('corn-rain', Array.from({ length: 16 }, (_, i) => { const one = corn(); one.alt = ''; one.style.cssText = `left: ${(i * 37 + 5) % 100}%; animation-delay: ${(i * 53) % 90 * 10}ms; --spin: ${((i * 71) % 9 - 4) * 90}deg`; return one; })),
      h('h2', { class: won ? 'crowned' : '' }, done ? words.done(now.won) : app.ending.title),
      part('scroll',
        done && h('p', { class: 'label' }, words.result(now.won)),
        done && party === 'targ' && part('prize', now.won >= PRIZE && h('img', { src: trophy(now.won), alt: '', width: 300, height: 400 }), h('p', {}, words.prize(now.won, app.ending.prize === 'first'))),
        app.ending.opened && h('p', {}, T.evening.opened),
        done && h('p', {}, app.ending.title),
        party && !done && h('p', { class: 'soft' }, `${words.game(now.at)}. ${words.score(now.won)}`),
        app.ending.earned && part('earned', h('img', { src: backImage(app.ending.earned), alt: '', width: 320, height: 520 }), h('p', {}, T.unlocked(T.people[app.ending.earned].place))),
        app.ending.earned && button(signed('carte', T.stories.of(T.people[app.ending.earned].name)), () => { app.visited = app.ending.earned; open('story'); }, 'plaque'),
        app.ending.standing
          ? h('ol', { class: 'standing', 'aria-label': app.ending.letters ? T.end.letters : app.ending.count ? T.end.scores : T.end.standing }, app.ending.standing.map(({ name, value }) => h('li', {}, h('span', {}, name), h('b', {}, value, app.ending.corn && corn()))))
          : h('p', { class: 'final' }, app.ending.sides.flatMap((name, i) => [h('span', {}, name), h('b', { class: app.ending.score[i] === Math.max(...app.ending.score) ? 'most' : '' }, String(app.ending.score[i]))])),
        app.ending.dare && part('newly dared', h('ul', {}, h('li', {}, h('img', { src: 'images/icons/provocare-gata.webp', alt: '', draggable: 'false' }), h('span', {}, T.dare.done(T.people[app.ending.dare.host].name))))),
        notches.length > 0 && part('newly', h('p', { class: 'label' }, T.raboj.fresh), stickOf(notches, cutting), h('ul', {}, notches.map((id) => h('li', {}, h('img', { src: `images/raboj/${id}.webp`, alt: '', draggable: 'false' }), h('span', {}, T.raboj.notches[id]))))),
        app.ending.path && pathSlate(app.ending.path),
        hansAtEnd(),
        h('ul', { class: 'said' }, app.ending.lines.map(({ id, face, line, glad }) => h('li', { class: glad ? 'glad' : '' }, h('img', { src: portrait(id, face), alt: '', width: 300, height: 300 }),
          h('p', {}, h('b', {}, T.people[id].name), line && inTongue(id, line))))),
        app.ending.cry && (app.ending.cry.text
          ? h('blockquote', { class: 'cry' }, h('p', {}, app.ending.cry.text), app.ending.cry.id && h('cite', {}, T.people[app.ending.cry.id].name))
          : part('cries', h('p', { class: 'label' }, T.strigaturi.pick), app.ending.cry.choice.map((text) => button(text, () => { app.ending.cry = { text }; playSound('good'); render(); }, 'cry')))),
        way && part('ahead', h('img', { src: 'images/icons/drum.webp', alt: '', draggable: 'false' }), h('div', {}, h('p', { class: 'label' }, T.ahead.title), h('p', {}, way.text)), way.label && button(way.label, way.act, 'plaque small')),
        app.ending.bear && part('sight wild', h('img', { src: 'images/places/aron-mic.webp', alt: T.end.bear, width: 420, height: 220 }), h('img', { class: 'bear', src: 'images/things/urs.webp', alt: '', width: 280, height: 188 })),
        app.ending.code && button([signOf('vorba'), T.sent.send], () => sendGame(app.ending.code, T.games[app.chosen].name), 'plaque small'),
        app.shared && h('p', { class: 'sent', role: 'status' }, app.shared),
        !party && !app.ending.daily && h('p', { class: 'soft' }, (({ won, played }) => T.end.record(won, played, T.setup.levels[app.ending.level]))(getRecord(app.chosen, app.ending.level)))),
      party
        ? part('row foot', button(signed('back', words.leave), () => (party === 'targ' ? go('map') : go('cover')), 'plaque'), button(signed('play', done ? words.again : words.go), () => (done || party === 'targ' ? go(party) : SIT_DOWN[party]()), 'red'))
        : app.ending.daily ? part('row foot', button(signed('usa', T.end.home), () => go('chest'), 'plaque'),
          Progress.getDays()?.result?.day === app.ending.daily ? button(signed('send', T.daily.share), sendDaily, 'red') : button(signed('again', T.daily.again), () => playDaily(app.ending.daily), 'red'))
        : part('row foot', button(signed('usa', T.end.home), () => go('chest'), 'plaque'),
          // With the same people it's another go at it; where others may come to the table, that's a choice too.
          app.ending.again?.people.length > 2 && button(signed('carti', T.end.again), newGame, 'plaque'),
          app.ending.again ? button(signed('revansa', T.end.revenge), revenge, 'red') : button(signed('carti', T.end.again), newGame, 'red'))));
  },
};
