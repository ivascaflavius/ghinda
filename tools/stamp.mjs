// Marks a folder that's about to be published as a new build, and writes down
// what's in each file, so whoever has an older build only fetches what changed.
//
//     node tools/stamp.mjs _site <build>
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [folder, build] = process.argv.slice(2);
if (!folder || !/^[\w.-]+$/.test(build ?? '')) throw new Error('node tools/stamp.mjs <folder> <build>');
const sw = readFileSync(join(folder, 'sw.js'), 'utf8');
const listed = [...sw.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
// The seasons aren't fetched ahead, but whoever has them keeps them.
const places = readdirSync(join(folder, 'images/places')).map((name) => `images/places/${name}`);
const print = (file) => createHash('sha256').update(readFileSync(join(folder, file === './' ? 'index.html' : file))).digest('hex').slice(0, 20);
const prints = Object.fromEntries([...new Set([...listed, ...places])].map((file) => [file, print(file)]));

const put = (text, from, to) => { if (!text.includes(from)) throw new Error(`sw.js has no ${from}`); return text.replace(from, () => to); };
writeFileSync(join(folder, 'sw.js'), put(put(sw, "const BUILD = 'dev';", `const BUILD = '${build}';`), 'const PRINTS = {};', `const PRINTS = ${JSON.stringify(prints)};`));
