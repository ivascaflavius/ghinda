// boot.js
// The loading screen: moves to a newer version if there is one, and fetches
// what the cover is made of. The rest follows behind it, and every screen waits
// for its own pictures, so nothing is seen coming in piece by piece. index.html has
// it already, so it's there before any of this is.

import { T } from './text.js';
import { h } from './dom.js';
import { FIRST, NEXT, REST } from './pictures.js';
import * as Updates from './updates.js';
import { without } from './dev.js';

const PATIENCE = 12000; // then the game starts with what there is
const KERNEL = 21; // px, as in css/base.css
const LONGEST = 45000; // for a new version, unless somebody would rather play

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const kept = []; // as long as they're held on to, the browser shows them at once
const asked = { done: 0, all: 0 };
export const fetchedSoFar = () => asked;
const fetchPicture = (name) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => { asked.done++; resolve(); };
  img.onerror = resolve;
  img.src = `images/${name}`;
  kept.push(img);
});

// While somebody is using the screen, nothing is fetched behind it: on a phone a
// dialog would have to wait in line with some hundreds of pictures.
const QUIET = 1800;
let touched = 0;
['pointerdown', 'keydown'].forEach((what) => addEventListener(what, () => { touched = performance.now(); }, { capture: true, passive: true }));
async function untilQuiet() {
  while (document.hidden || (touched && performance.now() - touched < QUIET)) await wait(300);
}

// onChange: an update is ready, or installing has become possible.
export async function boot(onChange) {
  const el = document.getElementById('boot');
  const [words, bar] = [el.querySelector('p'), el.querySelector('[role=progressbar]')];
  words.textContent = T.boot.table; // not in the page itself, which doesn't know the language
  bar.setAttribute('aria-label', T.boot.table);
  const grains = Math.round((bar.clientWidth - 16) / KERNEL);
  // One whole kernel after another.
  const show = (part) => { bar.style.setProperty('--at', Math.floor(part * grains + 1e-6) / grains); bar.setAttribute('aria-valuenow', Math.round(part * 100)); };

  const turned = innerWidth >= innerHeight ? '-tall.' : '-wide.';
  const older = Updates.hasOlder();
  // Whoever has the game already has the pictures of the dialogs too, so they can
  // be made ready now. The first time they'd have to be waited for.
  const now = [...FIRST.filter((name) => !name.includes(turned)), ...(older ? NEXT : [])];
  let moving = false; // to a newer version, which has the bar to itself
  let done = 0;
  asked.all = now.length;
  const pictures = Promise.all(now.map((name) => fetchPicture(name).then(() => { done++; if (!moving) show(done / now.length); })));

  if (older) {
    await Updates.startUpdates(onChange);
    if (await Updates.isNewer()) {
      moving = true;
      show(0);
      words.textContent = T.boot.fetching;
      let skip;
      const skipped = new Promise((resolve) => { skip = h('button', { type: 'button', class: 'btn quiet light', onclick: resolve }, T.boot.play); });
      const offer = setTimeout(() => el.append(skip), 2500);
      const had = await Promise.race([Updates.untilFetched(show).then(() => true), skipped, wait(LONGEST)]);
      clearTimeout(offer);
      skip.remove();
      if (had === true && Updates.updateReady()) {
        show(1);
        words.textContent = T.boot.starting;
        // The page is loaded again, unless another tab is still playing the old one.
        if (await Updates.switchToUpdate()) await wait(6000);
      }
      moving = false;
      words.textContent = T.boot.table;
      show(done / now.length);
    }
  }
  await Promise.race([pictures, wait(PATIENCE)]);
  show(1);
  // The first time, so the two don't fetch everything at once.
  if (!older) Updates.startUpdates(onChange);
  el.classList.add('gone');
  setTimeout(() => el.remove(), 500);

  const rest = [...(older ? [] : NEXT), ...REST.filter((name) => !name.includes(turned)), ...[...FIRST, ...REST].filter((name) => name.includes(turned))];
  if (without('fundal')) return;
  asked.all += rest.length;
  const next = async () => { while (rest.length) { await untilQuiet(); await fetchPicture(rest.shift()); } };
  for (let i = 0; i < 2; i++) next();
}
