// Opens the real page at many sizes, checks that nothing is cut off, and plays
// a whole game by tapping. Pictures of what failed go to tests/out.
//
//     node tests/browser.mjs                 all of it, several at once
//     node tests/browser.mjs --shard=1/3     a third of it, as the workflow does
//     node tests/browser.mjs --only=fair     only what has this in its name
//     SHOTS=1 node tests/browser.mjs         a picture of every screen
import { availableParallelism } from 'node:os';
import { browser, failed, jobs, problems, server } from './browser/harness.mjs';
import './browser/sizes.mjs';
import './browser/games.mjs';
import './browser/parties.mjs';
import './browser/pack.mjs';
import './browser/people.mjs';
import './browser/rest.mjs';

// The long ones first, or the last of them would run by itself at the end.
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const [part, parts] = (arg('shard') ?? '1/1').split('/').map(Number);
const mine = jobs.filter(({ name }) => !arg('only') || name.includes(arg('only'))).filter((_, i) => i % parts === part - 1);
if (!mine.length) problems.push('there is nothing to run');
const count = mine.length;
await Promise.all(Array.from({ length: Math.max(2, availableParallelism()) }, async () => {
  while (mine.length) {
    const { name, run } = mine.shift();
    const start = performance.now();
    await run().catch((err) => failed(name, err));
    console.log(`${((performance.now() - start) / 1000).toFixed(1).padStart(5)} s  ${name}`);
  }
}));
await browser.close();
server.close();
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
console.log(`All ${count} fine.`);
