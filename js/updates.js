// updates.js
// Installing the app, and moving to a newer version without
// ever interrupting anyone.

import { opensFull } from './whole.js';

let registration = null;
let switching = false;
let installEvent = null;
let changed = () => {};

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Local copies (which have a port) skip the service worker, so an edited file
// is always what you see. Add ?sw to the address to try it anyway.
const isPublished = () => location.port === '' || new URLSearchParams(location.search).has('sw');

export const isInstalled = () => opensFull || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// Every browser on an iPhone or iPad adds to the home screen by hand.
export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const canInstall = () => !isInstalled() && (!!installEvent || isApple());

// onChange: an update is ready, or installing has become possible.
export async function startUpdates(onChange) {
  changed = onChange;
  window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installEvent = event; changed(); });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear what's saved
    changed();
  });
  if (!('serviceWorker' in navigator) || !isPublished()) return;
  navigator.serviceWorker.addEventListener('message', ({ data }) => {
    if (data?.checked) step = `verifică ${data.checked}`;
    if (data?.fetched) step = `aduce ${Math.round(data.fetched * 100)}%`;
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (switching) location.reload(); });
  try {
    registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  } catch (err) {
    return; // private windows may refuse: everything still works online
  }
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', () => changed());
  });
  changed();
}

// The first ever visit has nothing to update from.
export const updateReady = () => !!registration?.waiting && !!navigator.serviceWorker.controller;

// For js/dev.js: what the worker is doing, and which builds are on the device.
let step = '';
export const workerNow = () => ({ shown: ['installing', 'waiting', 'active'].find((one) => registration?.[one]) ?? '-', step: registration?.installing ? step : '' });
export async function builds() {
  if (!('caches' in window)) return '-';
  const names = (await caches.keys().catch(() => [])).filter((name) => name.startsWith('ghinda-'));
  return (await Promise.all(names.map(async (name) => `${name.slice(7, 14)} (${(await (await caches.open(name)).keys()).length} fișiere)`))).join(', ') || '-';
}

export const lookForUpdate = () => registration?.update().catch(() => {});

// Asked for by hand, so it says how it went: ready, none or failed.
export const canLook = () => !!registration;
export async function lookNow(onStep) {
  if (updateReady()) return 'ready';
  const found = await Promise.race([registration.update().then(() => true, () => false), wait(15000)]);
  if (!found) return 'failed';
  if (!registration.installing) return updateReady() ? 'ready' : 'none';
  await untilFetched(onStep);
  return updateReady() ? 'ready' : 'failed';
}

// Reloads the page into the new version. False if another tab is in the way.
export async function switchToUpdate() {
  const { waiting } = registration;
  const channel = new MessageChannel();
  const answer = new Promise((resolve) => { channel.port1.onmessage = (event) => resolve(event.data); });
  switching = true;
  waiting.postMessage('switch', [channel.port2]);
  const agreed = await Promise.race([answer, wait(2000)]);
  if (!agreed) switching = false;
  return !!agreed;
}

// Somebody has been here before, so there may be something newer.
export const hasOlder = () => isPublished() && !!navigator.serviceWorker?.controller;

// Is there something newer, here already or on its way? Gives up soon, so a
// slow network never holds anyone up.
export async function isNewer(limit = 2500) {
  if (!registration) return false;
  if (!registration.waiting) await Promise.race([registration.update().catch(() => {}), wait(limit)]);
  return !!(registration.waiting || registration.installing);
}

// Until all of it has come. onStep: how much there is, from 0 to 1.
export async function untilFetched(onStep) {
  const next = registration.installing;
  if (!next) return;
  const hear = ({ data }) => { if (data?.fetched) onStep(data.fetched); };
  navigator.serviceWorker.addEventListener('message', hear);
  await new Promise((resolve) => { next.addEventListener('statechange', () => { if (next.state !== 'installing') resolve(); }); });
  navigator.serviceWorker.removeEventListener('message', hear);
}

export async function install() {
  const event = installEvent;
  if (!event) return;
  installEvent = null; // it can only be used once
  event.prompt();
  await event.userChoice;
  changed();
}
