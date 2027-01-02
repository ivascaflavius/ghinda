// ui/room.js
// What can be touched in the room with the chest, besides the chest: the
// bottle and the glass, the jug, the cat, the plates, the lamp, the peppers. Only for
// fun. None of it changes a game.

import { T } from '../text.js';
import { h, prop } from '../dom.js';
import { portrait } from '../speech.js';
import { hushHere, notice } from './notice.js';
import { playSound } from '../audio.js';
import { isOut, touchLamp } from '../lamp.js';
import { load, save } from '../settings.js';
import { dayOf } from '../daily.js';
import { bowlOf, feastOf, seasonOf } from '../holidays.js';
import { carve } from '../raboj.js';

const FULL = 6; // glasses in the bottle, every day anew
const KERNELS = 7; // from under the bowl, one a day
const DOUBLE = 3; // the glass after which the cards look double

// The plates, from left to right: where each hangs in the tall and in the wide
// picture, in percent, and its note. How many can be seen depends on the
// screen, so any few of them will do to call the snail.
const PLATES = [['mi', 0.7, 17.9], ['sol', 14.7, 26.4], ['mi', 28.8, 34.7], ['la', 43, 42.3], ['sol', 57.4, 50], ['do', 97.6, 57.6], ['mi', null, 66], ['sol', null, 73], ['la', null, 81.3], ['mi', null, 89.5], ['sol', null, 97.1]];
const NOTES = { mi: 0.841, sol: 1, la: 1.1225, do: 1.3348 }; // against the one that was recorded
const CALLED = 5; // plates rung before the snail comes

const today = () => dayOf(new Date());
const left = () => { const saved = load('palinca.v1'); return saved?.day === today() && saved.left >= 0 && saved.left <= FULL ? saved.left : FULL; };

// onNotch(ids): something was cut on the tally stick.
// stool: whether there's nothing on it the cat could lie on by mistake.
// prize: the picture of what was won at the fair, or null.
export function createRoom({ onNotch, say, prize = null, stool = true }) {
  const timers = [];
  const later = (ms, then) => { timers.push(setTimeout(then, ms)); };
  const notch = (id) => { const fresh = carve(id); if (fresh.length) onNotch(fresh); };
  const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const screen = () => wall.closest('.screen');

  // Somebody puts in a word.
  const whisper = ([id, text], { onclick = null, ms = 4200, reply = true } = {}) => notice({ picture: portrait(id, 'vesel'), face: true, title: T.people[id].name, text, ms, onclick, reply, here: true, say });

  // The bottle and the glass.
  let rest = left();
  let full = false;
  let drunk = 0;
  const bottle = h('span', { class: 'stands sticla' }, prop('sticla-goala'), prop('sticla', 'level'));
  const glass = h('span', { class: 'stands pahar' }, prop('pahar-gol'), prop('pahar-plin', 'level'));
  const show = () => {
    bottle.style.setProperty('--gone', rest === FULL ? '0%' : `${38 + (1 - rest / FULL) * 58}%`);
    glass.classList.toggle('poured', full); // not 'full', which is what the page is when it takes the whole screen
  };
  bottle.onclick = () => {
    again(bottle, 'nudged');
    if (full) { playSound('clink'); return; }
    if (!rest) { playSound('clink'); whisper(T.room.empty); return; }
    rest--;
    full = true;
    save('palinca.v1', { day: today(), left: rest });
    playSound('toarna');
    show();
  };
  glass.onclick = () => {
    if (!full) { playSound('clink'); again(glass, 'nudged'); return; }
    full = false;
    drunk++;
    again(glass, 'drunk');
    playSound('sorbi');
    show();
    if (!rest) { whisper(T.room.finished); notch('sticla'); } else if (drunk === DOUBLE) seeDouble();
  };
  show();
  function seeDouble() {
    whisper(T.room.double);
    const pack = screen()?.querySelector('.stool');
    if (!pack) return;
    const other = pack.cloneNode(true);
    other.querySelector('.pisica')?.remove();
    other.classList.add('ghost');
    other.setAttribute('aria-hidden', 'true');
    other.tabIndex = -1;
    pack.after(other);
    later(3200, () => other.remove());
  }

  // The bowl: what the season has, until there's no more of it today.
  const LOOKS = [bowlOf(new Date()), `${bowlOf(new Date())}-1`, 'gol'].map((name) => `images/blid/${name}.webp`);
  const tasted = load('blid.v1');
  let eaten = tasted?.day === today() && LOOKS[tasted.eaten] ? tasted.eaten : 0;
  const food = h('img', { class: 'prop', src: LOOKS[eaten], alt: '', width: 240, height: 200, draggable: 'false' });
  const bowl = h('span', { class: 'stands blid' }, prop('bob'), food);
  const kernels = load('boabe.v1');
  bowl.onclick = () => {
    again(bowl, 'nudged');
    if (eaten === LOOKS.length - 1) {
      if (bowl.classList.contains('lifted')) return;
      // Once a day there's something under it.
      if (load('boabe.v1')?.day !== today()) {
        const n = Math.min(KERNELS, (kernels?.n ?? 0) + 1);
        save('boabe.v1', { day: today(), n });
        bowl.classList.remove('nudged');
        playSound('bob');
        again(bowl, 'lifted');
        later(2400, () => bowl.classList.remove('lifted'));
        later(700, () => whisper(n < KERNELS ? [T.room.kernel[0], T.room.kernel[1](n)] : T.room.kernels));
        if (n === KERNELS) notch('boabe');
        return;
      }
      playSound('clink');
      whisper(T.room.bowl);
      return;
    }
    eaten++;
    save('blid.v1', { day: today(), eaten });
    food.src = LOOKS[eaten];
    playSound(LOOKS[0].includes('primavara') ? 'ou' : 'musca');
  };

  // The golden acorn, once it's been won.
  const cup = prize && h('span', { class: 'stands trofeu' }, h('img', { class: 'prop', src: prize, alt: '', width: 300, height: 400, draggable: 'false' }));
  if (cup) cup.onclick = () => { again(cup, 'nudged'); playSound('good'); whisper(T.room.prize); };

  // The jug: wine, a mouthful at a time. Empty, it can be lifted.
  const SIPS = 3;
  const poured = load('cana.v1');
  let sips = poured?.day === today() && poured.sips >= 0 && poured.sips <= SIPS ? poured.sips : 0;
  const jug = h('span', { class: 'stands cana' }, prop('bob'), prop('cana'));
  const wine = () => { jug.lastChild.src = `images/things/cana${sips === SIPS ? '-2' : sips ? '-1' : ''}.webp`; };
  wine();
  jug.onclick = () => {
    if (sips === SIPS) {
      if (jug.classList.contains('lifted')) return;
      playSound('clink');
      again(jug, 'lifted');
      later(2400, () => jug.classList.remove('lifted'));
      notch('cana');
      later(600, () => whisper(T.room.under));
      return;
    }
    sips++;
    save('cana.v1', { day: today(), sips });
    playSound('sorbi');
    again(jug, 'drunk');
    later(450, wine);
    if (sips === SIPS) { jug.classList.remove('nudged'); whisper(T.room.jug); }
  };

  // The cat: purrs, opens an eye, and at last sits with its back to everybody.
  const sleeping = prop('pisica');
  const cat = h('span', { class: 'stands pisica' }, sleeping, h('span', { class: 'eyes' }));
  // Some days it sleeps on the stool, over the cards, until it's asked to go. Not
  // on a phone, where the stool is before the chest and it would hide a drawer.
  let away = stool && matchMedia('(min-width: 640px), (min-aspect-ratio: 1/1)').matches && Math.random() < 0.16;
  let bothered = 0;
  cat.onclick = () => {
    if (away) { away = false; playSound('purr'); screen()?.querySelector('.on-lid')?.prepend(cat); again(sleeping, 'stirs'); return; }
    bothered++;
    playSound('purr');
    if (bothered === 3) {
      sleeping.src = 'images/things/pisica-ochi.webp';
      later(2400, () => { if (bothered < 5) sleeping.src = 'images/things/pisica.webp'; });
    } else if (bothered === 5) {
      sleeping.src = 'images/things/pisica-spate.webp';
      cat.classList.add('offended');
      whisper(T.room.cat);
      notch('pisica');
      return;
    }
    again(sleeping, 'stirs');
  };

  // The wall: plates that ring, the lamp, and peppers where there's room.
  let rung = 0;
  const plates = PLATES.map(([note, tall, wide]) => {
    const el = h('span', { class: `dish${tall === null ? ' far' : ''}`, style: `--tall: ${tall}%; --wide: ${wide}%` });
    el.onclick = () => {
      playSound('blid', 0, NOTES[note]);
      again(el, 'rung');
      if (++rung < CALLED) return;
      rung = 0;
      whisper(T.room.snail);
      const snail = prop('melc', 'crawls');
      screen()?.querySelector('.furniture').append(snail);
      snail.addEventListener('animationend', () => snail.remove());
    };
    return el;
  });
  const lamp = h('span', { class: 'lamp' });
  lamp.onclick = () => {
    playSound('fitil');
    touchLamp();
    if (isOut()) { whisper(T.room.dark, { ms: 2600 }); notch('lampa'); }
  };
  // Garlic by the end of November, against whatever walks at night.
  const garlic = feastOf(new Date()) === 'andrei';
  const peppers = garlic ? prop('andrei', 'hangs', 'calendar') : prop('ardei', 'hangs');
  peppers.onclick = () => { again(peppers, 'swings'); playSound('leaf'); whisper(garlic ? T.room.garlic : T.room.peppers); };
  const hung = h('div', { class: 'hung' }, plates, lamp, peppers);
  const wall = h('div', { class: 'room', 'aria-hidden': 'true' }, hung);

  // Between Christmas and Epiphany somebody knocks, once a day. It counts from the
  // moment the dog hears them, or it would bark at whoever only passes through.
  const came = () => load('colinda.v1') === dayOf(new Date());
  if (seasonOf(new Date()).carols && !came()) {
    // Not before the room itself can be seen, and somebody stays in it.
    const seen = (then) => later(2600, () => { if (screen()?.classList.contains('coming')) seen(then); else then(); });
    seen(() => {
    if (!wall.isConnected || document.querySelector('#overlay .sheet')) return;
    save('colinda.v1', dayOf(new Date()));
    playSound('latrat');
    later(1500, () => {
      if (!wall.isConnected || document.querySelector('#overlay .sheet')) return;
      playSound('knuckles');
      whisper(T.room.carols, { ms: 14000, reply: false, // they came by themselves, so they wait
        onclick: () => {
        playSound('colinda');
        const star = prop('steaua', 'carried');
        wall.append(star);
        star.addEventListener('animationend', () => { star.remove(); whisper(T.room.wishes); });
      } });
    });
    });
  }

  return { wall, catOnStool: away, things: { cat, prize: cup, bottle, glass, jug, bowl }, leave: () => { timers.forEach(clearTimeout); hushHere(); } };
}
