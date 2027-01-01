// app.js
// What's going on now, for everything that draws it or changes it. Nothing is
// saved from here: settings.js and progress.js do that.

import { getSettings } from './settings.js';
import { KINDS } from './kinds.js';
import { IN_ORDER } from './pachet.js';

export const app = {
  screen: 'cover', // cover | origin | looks | chest | setup | play | end | map | targ | sezatoare | locks
  dialog: null, // pause | settings | help | about | note | install | tabs | hint | round | visit | records | replace | wipe | last | daily | lexicon | review | lesson | taught | story | locklist | given | news
  under: [], // dialogs waiting beneath the one that's open
  shown: null, // the dialog on screen, which only slides in once
  seen: null, // the screen that was drawn last
  chosen: Object.hasOwn(KINDS, getSettings().last) ? getSettings().last : 'cruce', // the drawer that's open
  game: null, // the one that's going on, on the table or left for later; main.js loads it
  play: null, // the running table
  hint: null, // the tip being shown
  ending: null, // what the page after a game tells, see flow/finish.js
  learning: 'cruce', // the game that badea Vasile teaches
  leaf: 'records', // of the results: records | tally | habits | album
  atlas: 'map', // of the map: map | region | lexicon
  held: null, // the game that's waiting while a round of it is tried once more
  filed: null, // the round from the album that's being looked at: { key, at }
  sent: null, // a game somebody sent, as decode() gives it
  visited: null, // the place that's being looked at on the map
  unpacked: null, // a file waiting for a yes
  problem: null, // why a file couldn't be read
  mood: null, // what somebody says about the round
  room: null, // the things around the chest
  dailyDay: null, // whose game of the day is being looked at
  shared: null, // what came of sending a result
  fair: null, // drawn before the first game of it, so that the stalls can be seen
  lockAt: 0, // which lock is on the table
  lockGame: null, // whose locks are in the list, if not that one's
  board: null, // and its board
  choosing: false, // on a phone, whether the choices before a game are out
  thought: { key: null, found: null, done: false }, // what Hans finds in a round, see flow/thinking.js
  pack: { leaf: 'carti', order: [...IN_ORDER], down: false, at: null, back: false, deck: null }, // "Pachetul", as it was left
  arrived: Promise.resolve(), // kept once the pictures of the screen are here
};
