// tell.js
// What is said by the way: read out by screen readers, or on a plank at the
// top.

import { T } from './text.js';
import { playSound } from './audio.js';
import { notice } from './ui/notice.js';

// Cut on the tally stick.
export function notched(ids) {
  if (!ids.length) return;
  playSound('cutit', 0.2);
  notice({ picture: `images/raboj/${ids[0]}.webp`, title: T.raboj.fresh, text: ids.map((id) => T.raboj.notches[id]).join('. '), ms: 4600, say });
}

// For screen readers: what changed by itself, or as a result. The element is
// always there and only its text changes, or it wouldn't be read out.
export function say(text) { document.getElementById('said').textContent = text; }
