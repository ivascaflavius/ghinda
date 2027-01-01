// ui/arrive.js
// Pictures: a screen waits for its own, and those of the next one are fetched
// ahead.

import { DRAWERS, KINDS } from '../kinds.js';
import { backImage } from '../dom.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import { pictureOf, signImage } from '../franceze.js';
import { app } from '../app.js';

// A screen is shown whole, once its pictures are here, and not piece by piece.
// Whoever waits longer sees the acorn; after that it's shown as it is.
const PATIENCE = 6000;
export async function arrive(el) {
  if (!el) return;
  el.classList.add('coming');
  const paint = [el, ...el.querySelectorAll('h2, .paper, .drawers, .btn')].flatMap((one) => {
    const { backgroundImage, borderImageSource } = getComputedStyle(one);
    return `${backgroundImage} ${borderImageSource}`.match(/url\("[^"]+"\)/g) ?? [];
  });
  const files = new Set([...paint.map((url) => url.slice(5, -2)), ...[...el.querySelectorAll('img')].map((img) => img.src)]);
  if (app.screen === 'play') KINDS[app.chosen].deck.forEach((card) => files.add(pictureOf(card)));
  const loaded = [...files].map((src) => { const img = new Image(); img.src = src; return img.decode().catch(() => {}); });
  await Promise.race([Promise.all(loaded), new Promise((done) => { setTimeout(done, PATIENCE); })]);
  el.classList.replace('coming', 'came');
}

// Fetched ahead, so no card appears blank.
const tableImage = () => `images/table-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp`;
export function preload(deck, people) {
  const files = [tableImage(), backImage(Progress.currentBack()),
    ...deck.map((card) => pictureOf(card)), ...people.map((id) => portrait(id))];
  files.forEach((src) => { new Image().src = src; });
}

// While somebody reads the menu, what they'll most likely need next is
// fetched, one picture after another so nothing they're waiting for is slowed.
const warmed = new Set();
async function warm(files) {
  if (navigator.connection?.saveData) return;
  for (const src of [...files, tableImage()]) {
    if (warmed.has(src)) continue;
    warmed.add(src);
    await new Promise((done) => {
      const img = new Image();
      img.fetchPriority = 'low';
      img.onload = done;
      img.onerror = done;
      img.src = src;
    });
  }
}
export const warmUp = () => warm([
  ...(app.screen === 'origin' || app.screen === 'looks' ? [true, false].flatMap((french) => [pictureOf('verde-3', french), pictureOf('rosu-2', french), signImage('rosu', french)]) : []),
  ...(app.screen === 'cover' ? [`images/room-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp`, 'images/grinda.webp', 'images/hartie.webp', 'images/chest/capac.webp', 'images/chest/picioare.webp', ...DRAWERS.map((id, i) => `images/chest/sertar-${i + 1}.webp`)] : []),
  ...(['chest', 'setup'].includes(app.screen) ? [backImage(Progress.currentBack()), ...KINDS[app.chosen].deck.map((card) => pictureOf(card))] : []),
]);
