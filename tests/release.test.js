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
const inside = (folder, type) => readdirSync(new URL(`../${folder}`, import.meta.url), { recursive: true }).map((f) => `${folder}/${f.replaceAll('\\', '/')}`).filter((f) => f.endsWith(type));
const css = [...read('index.html').matchAll(/href="(css\/[^"]+)"/g)].map((m) => read(m[1])).join('\n');
const modules = inside('js', '.js').filter((f) => f !== 'js/pictures.js'); // that's only a list
const code = modules.map(read).join('\n');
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
  assert.deepEqual([...inside('js', '.js'), ...inside('css', '.css')].filter((f) => !listed.includes(f)), [], 'missing from sw.js');
  assert.deepEqual(inside('css', '.css').filter((f) => !read('index.html').includes(`"${f}"`)), [], 'missing from index.html');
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
  const painted = [...css.matchAll(/url\('\.\.\/([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(painted.length > 30);
  for (const f of [...people, ...faces, ...painted, 'images/cards/popa.webp', ...Object.keys(ro.region.parts).flatMap((what) => Object.keys(ro.region[what]).map((id) => `images/muzeu/${what}-${id}.webp`)), ...ANIMALS.map((id) => `images/afara/${id}.webp`), 'images/things/urs.webp', ...Object.keys(FEASTS).filter((id) => !['pasti', 'craciun'].includes(id)).map((id) => `images/calendar/${id}.webp`), ...NOTCHES.map((id) => `images/raboj/${id}.webp`), ...[...code.matchAll(/(?:acorn|some|pictures)\('([a-z]+)'|volumes\(\['([a-z]+)', '([a-z]+)'/g)].flatMap((m) => m.slice(1).filter(Boolean)).map((name) => `images/setari/${name}.webp`), ...DECK_32.map((card) => `images/cards/${card}.webp`)]) {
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
  const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) !== i), []);
});

test('every class the pages use has its styles', () => {
  const code = modules.filter((f) => !/^js\/(text|dev|franceze)/.test(f)).map(read).join('\n');
  const used = [...code.matchAll(/(?:part\(|class: )['`]([a-z -]+)/g)].flatMap((m) => m[1].trim().split(' '));
  const plain = ['foot', 'sharp']; // only to be found by
  assert.ok(used.length > 50);
  assert.deepEqual([...new Set(used)].filter((name) => name && !name.endsWith('-') && !plain.includes(name) && !new RegExp(`\\.${name}(?![a-z-])`).test(css)), []);
  // Told apart by the element, so there's no class to look for.
  ['table', 'td', 'tbody th'].forEach((el) => assert.match(css, new RegExp(`^${el} \\{`, 'm')));
  [...css.matchAll(/animation: ([a-z-]+)/g)].forEach(([, name]) => assert.ok(name === 'none' || css.includes(`@keyframes ${name}`), name));
});

// Which modules may ask for what's in a folder. The folders where a picture is
// named after a card, a person or a feast are checked by those names.
test('no picture is left over', () => {
  const names = (list) => (stem) => list.includes(stem);
  const in_ = (...files) => { const text = files.map(read).join('\n'); return (stem) => { const base = stem.replace(/-(\d|gol|goala|stinsa|panglica|mare|simplu)$/, ''); return [stem, base].some((one) => new RegExp(`['"\`/]${one}['"\`$.]`).test(text)); }; };
  const cards = [...DECK_32, 'popa'];
  const backs = IDS.map((id) => `verso-${id}`);
  const signs = ['ghinda', 'verde', 'rosu', 'duba'].map((suit) => `semn-${suit}`);
  const styles = inside('css', '.css');
  const all = in_(...modules, ...styles);
  const FOLDERS = {
    cards: names([...cards, ...backs, ...signs, ...[0, 1, 2, 3, 4, 5].map((n) => `patina-${n}`)]),
    franceze: names([...DECK_32, ...signs]), mari: names([...cards, ...backs]), 'mari-franceze': names(DECK_32),
    people: names(IDS.flatMap((id) => ['normal', ...DRAWN].map((face) => `${id}-${face}`))),
    places: names(IDS.flatMap((id) => ['mic', ...SEASONS].map((which) => `${id}-${which}`))),
    afara: names(ANIMALS), calendar: names(Object.keys(FEASTS)), raboj: (stem) => NOTCHES.includes(stem) || code.includes(`'raboj/${stem}'`), obiceiuri: names([...IDS, 'sasi']),
    muzeu: names(Object.keys(ro.region.parts).flatMap((what) => [...IDS, 'sasi'].map((id) => `${what}-${id}`))),
    tari: names(Object.values(ro.region.lands).flat().map(([, , picture]) => picture)),
    blid: names([...SEASONS.flatMap((season) => [season, `${season}-1`]), 'gol']),
    chest: (stem) => /^(sertar-[1-6]|joc-([1-6]|popa))$/.test(stem) || in_(...modules, ...styles)(stem),
    maini: (stem) => IDS.some((id) => stem === `tine-${id}`) || all(stem),
    setari: (stem) => ['noi', 'purtate', 'vechi'].some((age) => stem === `carti-${age}`) || all(stem),
    table: (stem) => /^urma-(vin|cerc|firimituri|coji|balta)$/.test(stem) || in_('js/ui/props.js', 'js/lamp.js')(stem),
    things: (stem) => /^(gramada|aschie)-[1-3]$/.test(stem) || all(stem),
    wood: in_(...styles),
  };
  const left = inside('images', '.webp').filter((file) => {
    const [folder, stem] = file.slice('images/'.length, -'.webp'.length).split('/');
    return stem ? !(FOLDERS[folder] ?? all)(stem) : !all(folder);
  });
  assert.deepEqual(left, []);
});

test('no module imports one that needs it first', () => {
  const uses = new Map(modules.map((file) => [file, [...read(file).matchAll(/from '(\.[^']+)'/g)].map((m) => new URL(m[1], `file:///${file}`).pathname.slice(1)).filter((f) => modules.includes(f))]));
  const done = new Set();
  const visit = (file, above) => {
    assert.ok(!above.includes(file), [...above, file].join(' > '));
    if (done.has(file)) return;
    uses.get(file).forEach((next) => visit(next, [...above, file]));
    done.add(file);
  };
  modules.forEach((file) => visit(file, []));
  assert.ok(uses.get('js/main.js').length > 30);
});

test('the documentation names only files that exist', () => {
  for (const doc of ['README.md', 'SPEC.md', ...inside('docs', '.md')]) {
    for (const [, path] of read(doc).matchAll(/`((?:js|css|tools|tests|art|images|docs)\/[\w.\/-]+\.\w+)`/g)) assert.ok(exists(path), `${doc}: ${path}`);
  }
});
