// whole.js
// The game over the whole screen. Installed on Android it opens like that by
// itself (manifest.webmanifest). In a browser it's asked for, which only works
// from a touch. Either way the clock and the battery are hidden, so they're
// shown here. An iPhone doesn't allow it, and keeps its own on top.
// Not called fullscreen.js: ad blockers stop any file of that name on github.io.

import { getSettings, saveSettings } from './settings.js';

const mode = matchMedia('(display-mode: fullscreen)');
/** Opened over the whole screen, as an installed game: nothing to switch. */
export const opensFull = mode.matches && !document.fullscreenElement;
export const canGoFull = () => !opensFull && !!document.fullscreenEnabled;
export const isFull = () => !!document.fullscreenElement;

let waiting = false; // chosen on another visit, and not yet given on this one
const ask = () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { waiting = false; }, () => {}); // not allowed just now
export function setFull(on) {
  saveSettings({ full: on });
  waiting = false;
  if (on) ask(); else if (isFull()) document.exitFullscreen().catch(() => {});
}

let battery = null;
let timer = null;
function show() {
  const full = opensFull || isFull() || mode.matches;
  document.documentElement.classList.toggle('full', full);
  clearTimeout(timer);
  if (!full || document.hidden) return;
  const now = new Date();
  document.getElementById('clock').textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const el = document.getElementById('battery');
  el.hidden = !battery;
  if (battery) {
    el.lastChild.textContent = `${Math.round(battery.level * 100)}%`;
    el.firstChild.style.setProperty('--left', battery.level);
    el.classList.toggle('filling', battery.charging);
    el.classList.toggle('low', !battery.charging && battery.level <= 0.15);
  }
  timer = setTimeout(show, 60000 - (now.getTime() % 60000) + 50); // as the minute turns
}

/** onChange: it went to the whole screen, or back. */
export async function startFullscreen(onChange) {
  document.addEventListener('fullscreenchange', () => { show(); onChange(); });
  mode.addEventListener('change', show);
  document.addEventListener('visibilitychange', show);
  // No page may do it before it's touched, so who chose it gets it at the first
  // touch that counts, on the loading screen too. Whoever then leaves it, with
  // Back for instance, isn't pulled in again.
  waiting = canGoFull() && getSettings().full;
  if (waiting && navigator.userActivation?.isActive) ask();
  document.addEventListener('click', (e) => { if (waiting && !e.target.closest('.full-toggle, .setting')) ask(); }, { capture: true });
  show();
  if (!navigator.getBattery) return; // Safari and Firefox don't tell
  battery = await navigator.getBattery().catch(() => null);
  ['levelchange', 'chargingchange'].forEach((type) => battery?.addEventListener(type, show));
  show();
}
