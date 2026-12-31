// What a release depends on. A module missing from a hand-written list would
// otherwise only show up as a blank page for somebody who is offline.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { APP_VERSION } from '../js/version.js';
import { DECK_32 } from '../js/deck.js';
import { DRAWN } from '../js/speech.js';
import { FEASTS, SEASONS } from '../js/holidays.js';
import { NOTCHES } from '../js/raboj.js';
import { IDS } from '../js/ai/characters.js';
import { T as ro } from '../js/text.js';
import { CHANGES } from '../js/text/changes.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url));
const sw = read('sw.js');
const listed = [...sw.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const workflow = read('.github/workflows/pages.yml');
const copied = workflow.match(/cp -r (.*?) _site/)[1].split(' ');

test('the version is the same everywhere', () => {
  assert.match(APP_VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(read('package.json')).version, APP_VERSION);
});

test('the version history is up to date, newest first, in both languages', () => {
  assert.equal(CHANGES[0][0], APP_VERSION.split('.').slice(0, 2).join('.'));
  const number = (version) => version.split('.').reduce((sum, n) => sum * 1000 + Number(n), 0);
  CHANGES.forEach(([version, day, ...texts], i) => {
    assert.match(day, /^20\d\d-\d\d-\d\d$/, version);
    assert.ok(texts.length === 2 && texts.every((text) => text.length > 10 && text.length <= 110), version);
    if (i) { assert.ok(number(CHANGES[i - 1][0]) > number(version), version); assert.ok(CHANGES[i - 1][1] >= day, version); }
  });
});

test('the offline copy holds every file', () => {
  const code = readdirSync(new URL('../js', import.meta.url), { recursive: true }).map((f) => `js/${f.replaceAll('\\', '/')}`).filter((f) => f.endsWith('.js'));
  assert.deepEqual(code.filter((f) => !listed.includes(f)), [], 'missing from sw.js');
  assert.deepEqual(listed.filter((f) => f !== './' && !exists(f)), [], 'listed but not there');
  for (const { src } of JSON.parse(read('manifest.webmanifest')).icons) assert.ok(listed.includes(src), src);
});

const ANIMALS = ['gaina', 'oaie', 'gaste', 'caruta', 'barza', 'bou', 'caine', 'iepure', 'sanie'];
test('every place has its four seasons, fetched only when needed', () => {
  for (const id of IDS) for (const season of SEASONS) {
    const f = `images/places/${id}-${season}.webp`;
    assert.ok(exists(f), f);
    assert.ok(!listed.includes(f), f);
  }
});

test('every picture the game asks for exists and works offline', () => {
  const people = IDS.flatMap((id) => [`images/people/${id}-normal.webp`, `images/places/${id}-mic.webp`, `images/cards/verso-${id}.webp`, `images/obiceiuri/${id}.webp`]);
  const faces = IDS.flatMap((id) => DRAWN.map((face) => `images/people/${id}-${face}.webp`));
  const css = [...read('style.css').matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);
  for (const f of [...people, ...faces, ...css, 'images/cards/popa.webp', ...Object.keys(ro.region.parts).flatMap((what) => Object.keys(ro.region[what]).map((id) => `images/muzeu/${what}-${id}.webp`)), ...ANIMALS.map((id) => `images/afara/${id}.webp`), 'images/things/urs.webp', ...Object.keys(FEASTS).filter((id) => !['pasti', 'craciun'].includes(id)).map((id) => `images/calendar/${id}.webp`), ...NOTCHES.map((id) => `images/raboj/${id}.webp`), ...[...read('js/main.js').matchAll(/(?:acorn|some|pictures)\('([a-z]+)'|volumes\(\['([a-z]+)', '([a-z]+)'/g)].flatMap((m) => m.slice(1).filter(Boolean)).map((name) => `images/setari/${name}.webp`), ...DECK_32.map((card) => `images/cards/${card}.webp`)]) {
    assert.ok(exists(f), f);
    assert.equal(listed.includes(f), !f.endsWith('-mare.webp'), `${f} in sw.js`); // those are only for large screens
  }
});

test('publishing copies everything, and stamps the build', () => {
  assert.deepEqual([...listed, 'sw.js'].map((f) => f.split('/')[0]).filter((f) => f !== '.' && !copied.includes(f)), []);
  assert.match(sw, /const BUILD = 'dev';/);
  assert.match(sw, /const PRINTS = \{\};/);
  assert.ok(workflow.includes('node tools/stamp.mjs _site "$GITHUB_SHA"'));
});

test('the picture shown when the link is shared exists and gets published', () => {
  const image = read('index.html').match(/og:image" content="https:\/\/[^/]+\/[^/]+\/([^"]+)"/)[1];
  assert.ok(exists(image), image);
  assert.ok(copied.includes(image.split('/')[0]) || workflow.includes(`cp ${image} _site/`), image);
});

test('browsers are told not to darken the light look themselves', () => {
  const css = read('style.css');
  const [first, ...others] = [...css.matchAll(/color-scheme: ([a-z ]+);/g)].map((m) => m[1]);
  assert.equal(first, 'only light');
  assert.ok(others.every((scheme) => scheme === 'dark'));
});

test('no file has a name that ad blockers stop', () => {
  // uBlock Origin has a rule for fullscreen.js on github.io, against pages that lock the screen.
  const bad = /(^|[/_-])(fullscreen|pop-?ups?|ads?|adverts?|banners?|analytics|track(er|ing)?|sponsors?|promo)\.(js|css|webp|png|svg)$/i;
  assert.deepEqual([...read('sw.js').matchAll(/'([^']+\.\w+)'/g)].map((m) => m[1]).filter((file) => bad.test(file)), []);
});

test('no two animations share a name, or the later one takes over both', () => {
  const names = [...read('style.css').matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) !== i), []);
});

test('every class the pages use has its styles', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const code = ['main.js', 'dom.js', 'ui/table.js', 'ui/region.js', 'ui/room.js', 'ui/props.js', 'ui/lockboard.js'].map((f) => readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8')).join('\n');
  const used = [...code.matchAll(/(?:part\(|class: )['`]([a-z -]+)/g)].flatMap((m) => m[1].trim().split(' '));
  const plain = ['foot']; // only to be found by
  assert.ok(used.length > 50);
  assert.deepEqual([...new Set(used)].filter((name) => name && !name.endsWith('-') && !plain.includes(name) && !new RegExp(`\\.${name}(?![a-z-])`).test(css)), []);
  // Told apart by the element, so there's no class to look for.
  ['table', 'td', 'tbody th'].forEach((el) => assert.match(css, new RegExp(`^${el} \\{`, 'm')));
  [...css.matchAll(/animation: ([a-z-]+)/g)].forEach(([, name]) => assert.ok(name === 'none' || css.includes(`@keyframes ${name}`), name));
});
