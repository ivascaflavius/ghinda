// sw.js
// Makes the app installable and playable offline. One build is saved as a
// whole and used as a whole, so files of two versions never mix. A new build
// is saved in the background and waits; the page says when to switch
// (js/updates.js), which it only does from the menu.
//
// Publishing replaces BUILD, which is what makes the browser see an update.
// tests/release.test.js checks that FILES is complete.

const BUILD = 'dev';
const PREFIX = 'ghinda-'; // other apps share this github.io address, and so the same cache storage
const CACHE = PREFIX + BUILD;

const FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'fonts/abril-fatface-latin-400-normal.woff2',
  'fonts/abril-fatface-latin-ext-400-normal.woff2',
  'fonts/alegreya-sans-latin-400-normal.woff2',
  'fonts/alegreya-sans-latin-700-normal.woff2',
  'fonts/alegreya-sans-latin-ext-400-normal.woff2',
  'fonts/alegreya-sans-latin-ext-700-normal.woff2',
  'icons/favicon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon.svg',
  'images/cover.webp',
  'images/plaque-red.svg',
  'images/plaque.svg',
  'images/stitch.svg',
  'images/table-tall.webp',
  'images/table-wide.webp',
  'images/cards/duba-10.webp',
  'images/cards/duba-2.webp',
  'images/cards/duba-3.webp',
  'images/cards/duba-4.webp',
  'images/cards/duba-9.webp',
  'images/cards/duba-as.webp',
  'images/cards/ghinda-10.webp',
  'images/cards/ghinda-2.webp',
  'images/cards/ghinda-3.webp',
  'images/cards/ghinda-4.webp',
  'images/cards/ghinda-9.webp',
  'images/cards/ghinda-as.webp',
  'images/cards/rosu-10.webp',
  'images/cards/rosu-2.webp',
  'images/cards/rosu-3.webp',
  'images/cards/rosu-4.webp',
  'images/cards/rosu-9.webp',
  'images/cards/rosu-as.webp',
  'images/cards/semn-duba.webp',
  'images/cards/semn-ghinda.webp',
  'images/cards/semn-rosu.webp',
  'images/cards/semn-verde.webp',
  'images/cards/verde-10.webp',
  'images/cards/verde-2.webp',
  'images/cards/verde-3.webp',
  'images/cards/verde-4.webp',
  'images/cards/verde-9.webp',
  'images/cards/verde-as.webp',
  'images/cards/verso-rosu.webp',
  'images/people/florea-banuitor.webp',
  'images/people/florea-ingrijorat.webp',
  'images/people/florea-normal.webp',
  'images/people/florea-siret.webp',
  'images/people/florea-vesel.webp',
  'images/people/ileana-normal.webp',
  'images/people/vasile-normal.webp',
  'images/things/lampa.webp',
  'js/audio.js',
  'js/deck.js',
  'js/dom.js',
  'js/errors.js',
  'js/main.js',
  'js/navigation.js',
  'js/phone.js',
  'js/play.js',
  'js/random.js',
  'js/settings.js',
  'js/speech.js',
  'js/text.js',
  'js/updates.js',
  'js/version.js',
  'js/ai/characters.js',
  'js/ai/cruce.js',
  'js/games/cruce.js',
  'js/text/ro.js',
  'js/ui/table.js',
];

self.addEventListener('install', (event) => {
  // 'reload' goes past the browser's own cache, which may hold older files.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

// Another open tab may be in the middle of something, still using the old files.
self.addEventListener('message', (event) => {
  if (event.data !== 'switch') return;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => {
    const alone = tabs.filter((tab) => tab.url.startsWith(self.registration.scope)).length <= 1;
    event.ports[0]?.postMessage(alone);
    return alone && self.skipWaiting();
  }));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return; // other sites are never saved
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true }))
    .then((saved) => saved || fetch(request)));
});
