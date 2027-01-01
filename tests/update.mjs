// Moves a real browser from one published build to the next, and counts what's
// fetched. The folders are made just as the workflow makes them.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = new URL('..', import.meta.url).pathname;
const temp = mkdtempSync(join(tmpdir(), 'ghinda-'));
const copying = readFileSync(join(root, '.github/workflows/pages.yml'), 'utf8').match(/- run: (mkdir _site .*)/)[1];
// change(folder) makes it another version; stamp: whether it's one with prints.
function publish(name, change = () => {}, stamp = true) {
  const folder = join(temp, name);
  execFileSync('bash', ['-c', copying.replaceAll('_site', `'${folder}'`)], { cwd: root });
  change(folder);
  if (stamp) execFileSync('node', [join(root, 'tools/stamp.mjs'), folder, name]);
  else edit(folder, 'sw.js', "const BUILD = 'dev'", `const BUILD = '${name}'`);
  return folder;
}
function edit(folder, file, from, to) {
  const text = readFileSync(join(folder, file), 'utf8');
  assert.ok(text.includes(from), `${file}: ${from}`);
  writeFileSync(join(folder, file), text.replace(from, () => to));
}
const version = (n) => (folder) => edit(folder, 'js/version.js', readFileSync(join(folder, 'js/version.js'), 'utf8').match(/APP_VERSION = '[^']+'/)[0], `APP_VERSION = '${n}'`);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
let site = null;
let stale = null; // a file that a server on the way still has from before
let broken = null; // a file that can't be had
let asked = [];
const server = createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, 'http://x');
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (file !== 'sw.js') asked.push(pathname.slice(1) || './');
  if (file === broken) { res.writeHead(503).end(); return; }
  try {
    const from = stale?.file === file && !search ? stale.site : site;
    const body = await readFile(join(from, file));
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain', 'cache-control': 'max-age=600' }).end(body);
  } catch (err) { res.writeHead(404).end(); }
}).listen(0);
const address = `http://localhost:${server.address().port}/?sw`;

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ro-RO' })).newPage();
page.on('pageerror', (err) => { throw err; });
const shows = (n) => page.waitForFunction((v) => document.documentElement.dataset.version === v && document.querySelector('.screen.cover') && !document.getElementById('boot'), n, { timeout: 60000 });
// Asks over and over, since waitForFunction doesn't wait for a promise's answer.
async function until(ask, arg) {
  for (let i = 0; i < 600; i++) {
    if (await page.evaluate(ask, arg).catch(() => false)) return; // it may be loading again
    await new Promise((done) => { setTimeout(done, 100); });
  }
  throw new Error(`never: ${ask}`);
}
const settled = (build) => until(async (name) => {
  const r = await navigator.serviceWorker.getRegistration();
  return r?.active?.state === 'activated' && !r.waiting && !r.installing && (await caches.keys()).join() === name;
}, `ghinda-${build}`);
// Everything that's saved, against the folder it should have come from.
async function whole(folder) {
  const saved = await page.evaluate(async () => {
    const cache = await caches.open((await caches.keys())[0]);
    const out = {};
    for (const request of await cache.keys()) {
      const sum = await crypto.subtle.digest('SHA-256', await (await cache.match(request)).arrayBuffer());
      out[decodeURI(new URL(request.url).pathname.slice(1))] = [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return out;
  });
  const { createHash } = await import('node:crypto');
  const listed = [...readFileSync(join(folder, 'sw.js'), 'utf8').match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1].replace('./', ''));
  for (const file of listed) assert.ok(saved[file], `${file} isn't saved`);
  for (const [file, sum] of Object.entries(saved)) assert.equal(sum, createHash('sha256').update(readFileSync(join(folder, file || 'index.html'))).digest('hex'), `${file} is of another build`);
}
// Opens the page once more, which finds the new build and moves to it.
async function move(name, folder, shown) {
  site = folder;
  asked = [];
  await page.goto(address);
  await shows(shown);
  await settled(name);
  const list = [...new Set(asked)].sort();
  await whole(folder);
  return list;
}

try {
  // Somebody who has a build from before there were prints.
  site = publish('v1', version('0.0.1'), false);
  await page.goto(address);
  await shows('0.0.1');
  await settled('v1');
  // One of the seasons, saved because it was seen.
  await page.evaluate(() => fetch('images/places/aron-vara.webp').then((r) => r.blob()));
  await until(async () => !!await caches.match('images/places/aron-vara.webp'));

  const second = publish('v2', (folder) => { version('0.0.2')(folder); appendFileSync(join(folder, 'css/base.css'), '\n/* 2 */\n'); });
  assert.deepEqual(await move('v2', second, '0.0.2'), ['css/base.css', 'js/version.js']);
  assert.ok(await page.evaluate(async () => !!await caches.match('images/places/aron-vara.webp')), 'the season is lost');

  // Something damaged on the device is fetched again, and what's new as well.
  await page.evaluate(async () => { const cache = await caches.open('ghinda-v2'); await cache.put('js/deck.js', new Response('nonsense', { headers: { 'content-type': 'text/javascript' } })); });
  const third = publish('v3', (folder) => { version('0.0.3')(folder); appendFileSync(join(folder, 'css/base.css'), '\n/* 2 */\n'); writeFileSync(join(folder, 'js/nou.js'), '// new\n'); edit(folder, 'sw.js', 'FILES = [\n', "FILES = [\n  'js/nou.js',\n"); });
  // The page itself can't start with a damaged file, so the worker is asked directly.
  site = third;
  asked = [];
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  await until(async () => !!(await navigator.serviceWorker.getRegistration()).waiting);
  assert.deepEqual([...new Set(asked)].sort(), ['js/deck.js', 'js/nou.js', 'js/version.js']);
  await page.evaluate(async () => { (await navigator.serviceWorker.getRegistration()).waiting.postMessage('switch', [new MessageChannel().port2]); });
  await settled('v3');
  await page.goto(address);
  await shows('0.0.3');
  await whole(third);

  // Interrupted: the older one goes on working, and the next try carries on.
  const fourth = publish('v4', (folder) => { version('0.0.4')(folder); appendFileSync(join(folder, 'css/base.css'), '\n/* 4 */\n'); });
  site = fourth;
  broken = 'css/base.css';
  await page.goto(address);
  await shows('0.0.3');
  broken = null;
  // A server on the way that hasn't heard of the new version yet.
  stale = { file: 'js/version.js', site: third };
  await move('v4', fourth, '0.0.4');
  stale = null;

  // Without a connection.
  await new Promise((done) => { server.close(done); server.closeAllConnections(); });
  await page.reload();
  await shows('0.0.4');
  console.log('Each build was moved to, whole, and only what changed was fetched.');
} finally {
  await browser.close();
  server.close();
  rmSync(temp, { recursive: true, force: true });
}
