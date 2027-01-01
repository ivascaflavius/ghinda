// flow/ahead.js
// "Drumul tău": after a game, the one thing that's closest. Nothing is lost by
// not doing it.

import { T } from '../text.js';
import { saveSettings } from '../settings.js';
import { IDS } from '../ai/characters.js';
import * as Progress from '../progress.js';
import { NOTCHES, has, OPENED } from '../raboj.js';
import { app } from '../app.js';
import { go, open } from '../view.js';
import { dareOf } from '../challenge.js';
import { weekOf } from '../evening.js';
import { PRIZE } from './parties.js';
import { choose, ORDER, today } from './saved.js';

/** { text, label, act } or null; without a label there's nothing to tap, since
 *  another game with the same people is what's needed. */
export function ahead(guest) {
  const says = T.ahead;
  const wins = (id) => Progress.winsWith(id);
  const left = (id) => Progress.NEEDED - wins(id);
  const begun = (id) => wins(id) > 0 && left(id) > 0;
  if (begun(guest)) return { text: says.place(T.people[guest].name, T.people[guest].place, left(guest)) };
  const fair = Progress.getFair();
  if (!Progress.placesLeft() && fair?.at > 0 && fair.at < ORDER.length) return { text: says.fairOn(fair.at + 1), label: says.toFair, act: () => go('targ') };
  if (!Progress.placesLeft() && !(Progress.getBest().wedding >= PRIZE)) return { text: says.fair, label: says.toFair, act: () => go('targ') };
  const other = IDS.filter(begun).sort((a, b) => left(a) - left(b))[0];
  if (other) return { text: says.place(T.people[other].name, T.people[other].place, left(other)), label: says.with(T.people[other].name), act: () => { saveSettings({ partner: other }); go('setup'); } };
  if (Progress.getDays()?.result?.day !== today()) return { text: says.daily, label: T.daily.title, act: () => { app.dailyDay = today(); app.shared = null; open('daily'); } };
  const dare = dareOf(weekOf(today()));
  if (!Progress.getDares().includes(dare.week)) return { text: `${T.dare.title}: ${T.dare.what[dare.id](T.people[dare.host].name)}`, label: T.dare.go, act: () => { saveSettings({ partner: dare.host }); choose(dare.game); go('setup'); } };
  const locks = Progress.getLocks().done.length;
  if (locks > 0 && locks < OPENED) return { text: says.locks(OPENED - locks), label: T.locks.title, act: () => { app.lockAt = Progress.getLocks().at; go('locks'); } };
  const next = IDS.find((id) => left(id) > 0);
  if (next) return { text: says.place(T.people[next].name, T.people[next].place, left(next)), label: says.with(T.people[next].name), act: () => { saveSettings({ partner: next }); go('setup'); } };
  const due = NOTCHES.filter((id) => !has(id)).length;
  return due ? { text: says.notches(due), label: T.raboj.title, act: () => { app.leaf = 'tally'; open('records'); } } : null;
}
