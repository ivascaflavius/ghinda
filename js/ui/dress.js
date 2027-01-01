// ui/dress.js
// How the table and the words are dressed: the place behind it, and the pack
// that is played with.

import { T } from '../text.js';
import * as Progress from '../progress.js';
import { seasonOf } from '../holidays.js';
import { lookOutside } from './outside.js';
import { isFrench, wearWords } from '../franceze.js';
import { app } from '../app.js';
import { atFair } from '../flow/saved.js';

// The table stands wherever it was put: indoors, or in one of the places won.
export function dress() {
  const el = document.querySelector('.screen.play');
  if (!el) return;
  const fairground = atFair();
  const place = fairground ? null : Progress.currentPlace();
  el.classList.toggle('placed', !!place || fairground);
  el.classList.toggle('fairground', fairground);
  el.classList.toggle('snowing', !!place && seasonOf(new Date()).snow);
  // The small picture is there at once and without a connection.
  const picture = (which) => (fairground ? `url('${new URL('images/targ/priveliste.webp', document.baseURI)}')` : place ? `url('${new URL(`images/places/${place}-${which}.webp`, document.baseURI)}')` : 'none');
  el.style.setProperty('--place', picture(seasonOf(new Date()).name));
  el.style.setProperty('--soon', picture('mic'));
  lookOutside(el, place);
}

// The words go with the cards: which pack, and whether Popa is on the table.
let worn = '';
export function wear() {
  const now = `${isFrench()} ${app.chosen === 'popa'}`;
  if (now === worn) return;
  worn = now;
  wearWords(T, isFrench(), app.chosen === 'popa');
}
