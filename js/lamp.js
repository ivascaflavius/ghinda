// lamp.js
// One light for the whole game: as it is outside, by the lamp, or with the lamp
// out. Touching a lamp, on the wall or on the table, is the same as choosing it
// in the settings, and it stays that way. css/light.css does the rest.

import { getSettings, saveSettings } from './settings.js';

export const isOut = () => getSettings().light === 'stinsa';

// Another picture, not a darker one: Safari kept the old look when only the
// filter changed.
export const lampLook = () => `images/table/lampa-sus${isOut() ? '-stinsa' : ''}.webp`;

export function applyLight() {
  const { light } = getSettings();
  const root = document.documentElement.classList;
  root.toggle('lamplit', light !== 'zi');
  root.toggle('out', light === 'stinsa');
  root.toggle('late', light === 'aprinsa' && new Date().getHours() < 5); // the oil is running low
  document.querySelectorAll('.props .lampa-sus').forEach((lamp) => { if (lamp.getAttribute('src') !== lampLook()) lamp.src = lampLook(); });
  document.querySelector('meta[name="theme-color"]').content = light === 'stinsa' ? '#1d140c' : '#4a3220';
}
/** light: 'zi', 'aprinsa' or 'stinsa'. */
export function setLight(light) {
  // Lit again, it's as it was before it was put out.
  saveSettings(light === 'stinsa' ? { light } : { light, lit: light });
  applyLight();
}
export const touchLamp = () => setLight(isOut() ? getSettings().lit : 'stinsa');
