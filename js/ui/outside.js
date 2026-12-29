// ui/outside.js
// What goes by the window behind the table, one at a time: hens, geese, a cart
// of hay. Which ones depends on the place and on the time of the year. Tapped,
// they make their sound and hurry off. None of it changes a game.

import { h } from '../dom.js';
import { playSound } from '../audio.js';
import { feastOf, seasonOf } from '../holidays.js';

// How high each is, as part of the window, how many seconds it needs to get
// across, and what it sounds like.
const ANIMALS = {
  gaina: [0.34, 26, 'cotcodac'], oaie: [0.42, 30, 'talanga'], gaste: [0.36, 28, 'gagait'], caruta: [0.6, 22, 'copite'], barza: [0.46, 32, 'clampanit'],
  bou: [0.6, 34, 'talanga'], caine: [0.4, 18, 'latrat'], iepure: [0.26, 9, null], sanie: [0.56, 16, 'zurgalai'], urs: [0.5, 30, null],
};
const WARM = { florea: ['gaina', 'gaina', 'caine', 'caruta'], vasile: ['oaie', 'oaie', 'caine'], patru: ['gaste', 'gaste', 'caruta', 'gaina'], ileana: ['caruta', 'gaina', 'oaie'], hans: ['gaste', 'caruta', 'caine'], aron: ['urs', 'caine', 'caruta'] };
const COLD = { florea: ['sanie', 'caine'], vasile: ['iepure', 'caine'], patru: ['sanie', 'iepure'], ileana: ['sanie', 'iepure'], hans: ['iepure', 'sanie'], aron: ['sanie', 'iepure', 'caine'] };

/** Who may go by, at a place on a day. The hay is brought in from June on, the
 *  storks are here from the end of March to August, and bears sleep in winter. */
export function whoGoesBy(place, date) {
  const { snow, name } = seasonOf(date);
  if (snow) return COLD[place];
  const month = date.getMonth() + 1;
  if (feastOf(date) === 'rusalii' && place !== 'patru') return ['bou'];
  return [...WARM[place].filter((who) => who !== 'caruta' || name !== 'primavara'), ...(place === 'hans' && month >= 4 && month <= 8 ? ['barza', 'barza'] : [])];
}

const FIRST = [9e3, 20e3];
const NEXT = [35e3, 80e3];
const between = ([a, b]) => a + Math.random() * (b - a);
let stop = () => {};

// screen: the table's. The table lies over the window and takes the taps, so
// they're looked for here, wherever nothing else wants them.
export function lookOutside(screen, place) {
  stop();
  if (!place || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const window_ = h('div', { class: 'outside', 'aria-hidden': 'true' });
  screen.prepend(window_);
  let timer = null;
  let last = null;
  let now = null; // { img, walk, sound }
  const wait = (range) => { timer = setTimeout(pass, between(range)); };
  function pass() {
    if (!screen.isConnected) return;
    if (document.hidden || document.querySelector('#overlay .sheet')) { wait(FIRST); return; }
    const all = whoGoesBy(place, new Date());
    const others = all.filter((id) => id !== last);
    const id = (others.length ? others : all)[Math.floor(Math.random() * (others.length || all.length))];
    last = id;
    const [high, seconds, sound] = ANIMALS[id];
    const back = Math.random() < 0.5; // from the right
    const img = h('img', { src: id === 'urs' ? 'images/things/urs.webp' : `images/afara/${id}.webp`, alt: '', draggable: 'false', class: `walks${id === 'iepure' ? ' hops' : ''}` });
    const who = h('div', { class: 'passer', style: `height: ${high * 100}%${back ? '; scale: -1 1' : ''}` }, img);
    img.onload = () => {
      window_.append(who);
      const far = window_.clientWidth;
      const wide = who.offsetWidth;
      const steps = [{ translate: `${-wide}px 0` }, { translate: `${far}px 0` }];
      // Wide windows take longer, though not as much longer as they are wide.
      const walk = who.animate(back ? steps.reverse() : steps, { duration: seconds * 1000 * Math.max(0.8, Math.sqrt(far / 500)), fill: 'both' });
      now = { who, walk, sound };
      walk.onfinish = () => { who.remove(); now = null; wait(NEXT); };
    };
    img.onerror = () => wait(NEXT);
  }
  const tapped = (e) => {
    if (!now || e.target.closest('button, a, .prop, .card, .panel, .bar')) return;
    const box = now.who.getBoundingClientRect();
    if (e.clientX < box.left - 8 || e.clientX > box.right + 8 || e.clientY < box.top - 8 || e.clientY > box.bottom + 8) return;
    playSound(now.sound ?? 'leaf');
    now.walk.updatePlaybackRate(3.2);
    now.who.classList.add('hurried');
  };
  screen.addEventListener('click', tapped);
  wait(FIRST);
  stop = () => { clearTimeout(timer); now?.walk.cancel(); window_.remove(); screen.removeEventListener('click', tapped); stop = () => {}; };
}
