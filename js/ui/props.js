// ui/props.js
// What's on the table besides the cards, all of it seen from above. The food
// can be eaten, the drinks drunk, and the lamp turned down. The places are in
// css/props.css. None of it covers a card or changes the game.

import { h, prop } from '../dom.js';
import { playSound } from '../audio.js';
import { lampLook, touchLamp } from '../lamp.js';
import { feastOf, seasonOf } from '../holidays.js';

// What each of them has brought to eat.
const SNACKS = { florea: 'slanina', vasile: 'branza', patru: 'rosii', ileana: 'muraturi', hans: 'nuci', aron: 'sare' };
const TEMPTING = ['slanina', 'branza', 'cozonac']; // to a cat
const TRAYS = ['tava', 'tava-1', 'tava-2', 'tava-3']; // as it's drunk
const SIPS = 3;

// Most are eaten in three bites, what's only for the holidays in two.
const FEAST = { oua: ['oua', 'oua-1', 'oua-3'], cozonac: ['cozonac', 'cozonac-1', 'cozonac-2'] };
const stages = (name) => (FEAST[name] ?? [name, `${name}-1`, `${name}-2`, `${name}-3`]);
const onTable = (name, cls) => prop(name, cls, 'table');
const show = (img, name) => { img.src = `images/table/${name}.webp`; };

// onToast() -> whether they drank; onEaten(id, what), onStolen(id): whose food it was;
// onFeast(id): what's there for a feast was tapped.
export function createProps({ people, packed, onToast, onEaten, onStolen, onFeast, onSpilt: speakUp }) {
  const others = people.filter(Boolean);
  const host = others[Math.floor(Math.random() * others.length)];
  const season = seasonOf(new Date());
  const snack = season.eggs ? 'oua' : season.carols ? 'cozonac' : SNACKS[host];
  const again = (el) => { el.classList.remove('nudged'); void el.offsetWidth; el.classList.add('nudged'); };
  let timer = null;

  const tray = onTable('tava');
  const el = h('div', { class: `props${packed ? ' packed' : ''}`, 'aria-hidden': 'true' }, tray);
  TRAYS.slice(1).forEach((look) => { new Image().src = `images/table/${look}.webp`; });
  // What's left behind lies where the thing stood, a little to the side.
  const leave = (mark, place) => el.prepend(onTable(`urma-${mark}`, `${place} trace`));
  let drunk = 0;
  tray.onclick = () => {
    again(tray);
    if (drunk === TRAYS.length - 1) { playSound('clink'); return; }
    if (!onToast()) return;
    drunk++;
    show(tray, TRAYS[drunk]);
    if (drunk === 2) leave('cerc', 'tava');
  };

  // Eaten a bite at a time.
  function edible(name, cls, sound, done) {
    const looks = stages(name);
    const img = onTable(name, cls);
    let at = 0;
    img.onclick = () => {
      again(img);
      if (at >= looks.length - 1) { playSound('tap'); return; }
      at++;
      show(img, looks[at]);
      playSound(sound);
      if (at === looks.length - 1) done?.();
    };
    img.untouched = () => at === 0;
    img.finish = () => { at = looks.length - 1; show(img, looks[at]); };
    looks.slice(1).forEach((look) => { new Image().src = `images/table/${look}.webp`; });
    return img;
  }
  const food = edible(snack, 'snack', snack === 'oua' ? 'ou' : 'musca', () => { leave(['nuci', 'oua'].includes(snack) ? 'coji' : 'firimituri', 'snack'); onEaten(host, snack); });
  const bread = edible('paine', 'paine', 'musca', () => leave('firimituri', 'paine'));

  const wine = onTable('ulcior');
  let sips = 0;
  wine.onclick = () => {
    again(wine);
    if (sips >= SIPS) { playSound('tap'); return; }
    sips++;
    playSound('sorbi');
    if (sips === SIPS) { show(wine, 'ulcior-gol'); leave('vin', 'ulcior'); }
  };
  const lamp = onTable('lampa-sus');
  lamp.src = lampLook();
  ['', '-stinsa'].forEach((look) => { new Image().src = `images/table/lampa-sus${look}.webp`; });
  lamp.onclick = () => { playSound('fitil'); touchLamp(); };
  el.append(food, bread, wine, lamp);

  // What the time of the year puts on the table. Tapped, it says what it is.
  const feast = feastOf(new Date());
  if (feast && !['pasti', 'craciun'].includes(feast)) {
    const thing = prop(feast, 'feast', 'calendar');
    thing.onclick = () => { again(thing); playSound('leaf'); onFeast(feast); };
    el.append(thing);
  }

  // Now and then a paw comes over the edge.
  let robbed = false;
  function steal() {
    if (robbed || !TEMPTING.includes(snack) || !food.untouched() || !food.offsetWidth) return false;
    robbed = true;
    const paw = onTable('laba');
    const spot = food.getBoundingClientRect();
    const table = el.getBoundingClientRect();
    paw.style.top = `${spot.top - table.top + spot.height * 0.42}px`;
    paw.style.setProperty('--reach', `${spot.left - table.left + spot.width * 0.62}px`);
    paw.style.setProperty('--edge', `${-table.left}px`);
    el.append(paw);
    timer = setTimeout(() => {
      food.finish();
      playSound('collect');
      timer = setTimeout(() => { paw.remove(); onStolen(host); }, 900);
    }, 1000);
    return true;
  }
  // A fly, now and then, for as long as there's something to eat.
  let buzz = null;
  function visit() {
    if (!food.untouched() || !food.offsetWidth || document.hidden) return;
    const fly = h('i', { class: 'fly' });
    const spot = food.getBoundingClientRect();
    const table = el.getBoundingClientRect();
    fly.style.left = `${spot.left - table.left + spot.width * (0.35 + Math.random() * 0.3)}px`;
    fly.style.top = `${spot.top - table.top + spot.height * (0.4 + Math.random() * 0.2)}px`;
    const off = () => { fly.classList.add('off'); fly.addEventListener('animationend', () => fly.remove(), { once: true }); };
    fly.onclick = () => { playSound('tap'); off(); };
    el.append(fly);
    buzz = setTimeout(off, 14000);
  }
  if (Math.random() < 0.3) buzz = setTimeout(visit, 30000 + Math.random() * 60000);
  // Thrown too hard, a card takes a glass with it. Once is enough.
  let spilt = false;
  function spill() {
    if (spilt || !tray.offsetWidth) return;
    spilt = true;
    const glass = prop('varsat', 'spilt', 'table');
    el.append(glass, onTable('urma-balta', 'spilt trace'));
    playSound('clink');
    speakUp?.();
  }
  return { el, steal, spill, destroy: () => { clearTimeout(timer); clearTimeout(buzz); } };
}
