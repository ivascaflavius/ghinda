// The chest, dialogs, and what comes by now and then.
import { begin, catHome, job, open, OUT, playOn, press, problems, settle } from './harness.mjs';

// The name beside the acorn in both kinds of letters, and what's on the chest
// at even distances.
for (const [w, h] of [[320, 568], [390, 844], [744, 1133], [844, 390], [1440, 800], [2560, 1440]]) {
  job(`${w}x${h} the chest`, async () => {
    const { page, context } = await open(w, h, 1, { hints: false, from: 'florea' });
    for (const old of [true, false]) {
      const beside = await page.evaluate((on) => {
        document.querySelector('.title').closest('.old, :root').classList.toggle('old', on);
        document.documentElement.classList.toggle('old', on);
        const h1 = document.querySelector('.title h1');
        return h1.scrollWidth <= h1.clientWidth && h1.clientHeight < h1.querySelector('img').clientHeight * 1.5;
      }, old);
      if (!beside) problems.push(`${w}x${h} the name is not beside the acorn (${old ? 'old' : 'new'} letters)`);
    }
    await press(page, 'No, dă!');
    await catHome(page);
    const gaps = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.on-lid > *')].map((el) => el.getBoundingClientRect()).filter((b) => b.width);
      return boxes.slice(1).map((b, i) => b.left - boxes[i].right);
    });
    if (h > 480) {
      // The cat turned round keeps its shape, and the jug is emptied, then lifted.
      for (let i = 0; i < 5; i++) await page.locator('.stands.pisica').click();
      const shape = async () => { const box = await page.locator('.stands.pisica img').boundingBox(); return box.width / box.height; };
      for (let i = 0; i < 40 && Math.abs(await shape() - 238 / 380) > .02; i++) await new Promise((done) => { setTimeout(done, 50); });
      if (Math.abs(await shape() - 238 / 380) > .02) problems.push(`${w}x${h} the cat is out of shape: ${await shape()}`);
      for (let i = 0; i < 4; i++) { await page.locator('.stands.cana').click(); await page.clock.runFor(1000); }
      if (!await page.locator('.stands.cana.lifted').count()) problems.push(`${w}x${h} the jug is not lifted`);
    }
    if (h > 480 && (gaps.length !== 4 || Math.min(...gaps) < 4 || Math.max(...gaps) - Math.min(...gaps) > 2)) problems.push(`${w}x${h} the things on the chest are not evenly set: ${gaps}`);
    if (await page.locator('.stands.cutie').isVisible()) {
      await page.locator('.stands.cutie').click();
      await page.clock.runFor(600); // its lid goes up first
      if (!await page.getByRole('dialog', { name: 'Pachetul' }).count()) problems.push(`${w}x${h} the box on the chest does not open the pack`);
      // Its button with two names keeps its picture where it is.
      const at = async () => (await page.locator('.pack-does .btn:nth-child(4) img').boundingBox()).x;
      const before = await at();
      await page.locator('.pack-does .btn:nth-child(4)').click();
      if (Math.abs(await at() - before) > .5) problems.push(`${w}x${h} the button that turns the pack moves its picture`);
    } else if (h > 480) problems.push(`${w}x${h} the box is not on the chest`);
    await context.close();
  });
}

// A dialog opened from another one lies over it, and the lower one is still the
// same when somebody comes back, read as far as it was.
// The slate of the dev mode: it opens, goes up out of the way, scrolls, and lets
// the screen rest when nothing happens.
job('the dev slate', async () => {
  for (const [width, height] of [[320, 568], [844, 390]]) {
    const { page, context } = await open(width, height, 1, { hints: false, from: 'florea' });
    const where = `${width}x${height} dev`;
    await press(page, 'Despre');
    const version = page.locator('#overlay').getByText(/^\D*\d+\.\d+\.\d+/).last();
    for (let i = 0; i < 7; i++) await version.click();
    const slate = page.locator('#dev');
    await slate.waitFor();
    await press(page, 'Închide');
    await press(page, 'No, dă!');
    await page.locator('.screen.chest').waitFor();
    await page.clock.runFor(1000);
    await page.clock.runFor(9000);
    if (await slate.locator('button').textContent() !== 'repaus') problems.push(`${where}: frames are counted while nothing moves`);
    await slate.locator('button').click();
    await page.clock.runFor(600);
    if (!/pierdute \d/.test(await slate.locator('pre').textContent())) problems.push(`${where}: nothing on the slate`);
    // At once, before the log is written over it.
    if (!await slate.locator('pre').evaluate((el) => { el.textContent = 'x\n'.repeat(60); return el.scrollHeight > el.clientHeight + 100; })) problems.push(`${where}: the slate doesn't scroll`);
    await page.clock.runFor(1200); // the log is back, and as high as it was
    const up = () => slate.evaluate((el) => parseFloat(el.style.getPropertyValue('--up')));
    const before = await slate.locator('button').boundingBox();
    await page.mouse.move(before.x + 20, before.y + 12);
    await page.mouse.down();
    await page.mouse.move(before.x + 20, before.y - 60, { steps: 4 });
    await page.mouse.up();
    if (Math.abs(await up() - 72) > 3) problems.push(`${where}: pulled up by 72, it went ${await up()}`);
    if (!await page.locator('#dev.open').count()) problems.push(`${where}: pulling it closed it`);
    await context.close();
  }
});

job('what is felt', async () => {
  for (const [touch, reduced] of [[1, 'no-preference'], [1, 'reduce'], [0, 'no-preference']]) {
    const { page, context, look } = await open(390, 844, touch, { from: 'hans', muted: true });
    const where = `touch ${touch}, motion ${reduced}`;
    await page.emulateMedia({ reducedMotion: reduced });
    await page.evaluate(() => { window.felt = []; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (what) => { window.felt.push(what.join()); return true; } }); });
    const feltNow = async () => { await page.evaluate(async () => { const { playSound } = await import('./js/audio.js'); playSound('slam'); playSound('card'); }); await page.clock.runFor(50); return page.evaluate(() => window.felt.splice(0).join(' ')); };
    await press(page, 'Setări');
    await press(page, 'Sunet și vorbă');
    const toggle = page.getByRole('switch', { name: 'Vibrații' });
    if (await toggle.count() !== touch) problems.push(`${where}: the setting is there ${await toggle.count()} times`);
    const before = await feltNow();
    if (before !== (touch && reduced !== 'reduce' ? '12' : '')) problems.push(`${where}: at first "${before}" is felt`);
    if (touch) {
      await toggle.click();
      await page.clock.runFor(50);
      const [atOnce, after] = [await page.evaluate(() => window.felt.splice(0).join(' ')), await feltNow()];
      if (`${atOnce}|${after}` !== (reduced === 'reduce' ? '28|12' : '|')) problems.push(`${where}: switched, "${atOnce}|${after}" is felt`);
      await toggle.scrollIntoViewIfNeeded();
      await look(`felt-${reduced}`);
    }
    await context.close();
  }
});

job('starting all over', async () => {
  for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [568, 320, 1], [1366, 650, 0]]) for (const [language, records, start, close, all] of [['ro', 'Recorduri', 'Ia-o de la început', 'Închide', 'Șterge tot'], ['en', 'Records', 'Start all over', 'Close', 'Delete everything']]) {
    const { page, context, look } = await open(width, height, touch, { language, from: 'hans', v: 3 });
    const where = `${language} ${width}x${height}`;
    await page.evaluate(() => { localStorage.setItem('ghinda.wins.v1', '{"hans":3}'); localStorage.setItem('other.app', 'stays'); });
    await page.reload();
    await press(page, 'No, dă!');
    await press(page, records);
    await press(page, start);
    await look(`wipe-${language}`);
    await press(page, close);
    if (!await page.evaluate(() => localStorage.getItem('ghinda.wins.v1'))) problems.push(`${where}: closing deletes`);
    await press(page, start);
    await press(page, all);
    await page.locator('.screen.cover').waitFor();
    const left = await page.evaluate(() => JSON.stringify([localStorage.getItem('ghinda.wins.v1'), localStorage.getItem('other.app'), JSON.parse(localStorage.getItem('ghinda.settings.v1')).language, JSON.parse(localStorage.getItem('ghinda.settings.v1')).from ?? null]));
    if (left !== `[null,"stays","${language}",null]`) problems.push(`${where}: what is left is ${left}`);
    await press(page, 'No, dă!');
    await page.locator('.screen.origin').waitFor();
    await context.close();
  }
});

job('dialogs over one another', async () => {
  const { page, context } = await open(390, 844, 1, { hints: false, from: 'florea' });
  const layers = () => page.evaluate(() => ['beneath', 'overlay', 'parting'].map((id) => document.querySelector(`#${id} h2`)?.textContent ?? '').join());
  const rest = async () => { await page.evaluate(settle); await page.waitForFunction(() => !document.querySelector('#parting').firstElementChild); };
  await press(page, 'Despre');
  await press(page, 'Pachetul');
  await rest();
  if (await layers() !== 'Despre,Pachetul,') problems.push(`the pack over About: ${await layers()}`);
  await page.evaluate(() => { document.querySelector('#overlay .sheet').dataset.same = '1'; });
  await page.locator('#overlay [data-card="duba-as"] button').click();
  await rest();
  if (await layers() !== 'Pachetul,As de dubă,') problems.push(`a card over the pack: ${await layers()}`);
  const at = await page.evaluate(() => document.querySelector('#beneath .scroll').scrollTop); // as far as the card
  if (await page.getByRole('button', { name: 'Amestecă', exact: true }).count()) problems.push('the dialog beneath can be reached');
  await press(page, 'Înapoi la pachet');
  await rest();
  await page.clock.runFor(100); // the flying card goes two frames after it lands
  const back = await page.evaluate(() => ({ same: document.querySelector('#overlay .sheet').dataset.same, top: document.querySelector('#overlay .scroll').scrollTop, left: document.querySelectorAll('.flying-card, .taken-out').length }));
  if (!back.same || Math.abs(back.top - at) > 2 || back.left) problems.push(`the pack was made anew or moved: ${JSON.stringify(back)}, ${at}`);
  // The card's buttons keep a layer of their own, and the shade doesn't lie over the pack on the way back.
  await page.locator('#overlay [data-card="duba-as"] button').click();
  if (await page.locator('.stage').evaluate((el) => getComputedStyle(el).visibility) !== 'visible') problems.push('the card is not drawn until it lands');
  await rest();
  await page.evaluate(() => { [...document.querySelectorAll('#overlay .red')].at(-1).click(); });
  const shade = await page.evaluate(() => ['overlay', 'parting'].map((id) => getComputedStyle(document.querySelector(`#${id} .backdrop`), '::before').opacity).join());
  if (shade !== '1,0') problems.push(`the shade over the pack on the way back: ${shade}`);
  await rest();
  await page.clock.runFor(100);
  await page.goBack();
  await rest();
  if (await layers() !== ',Despre,') problems.push(`back in About: ${await layers()}`);
  // While the phone's bars are over the game, all of it is one layer.
  const kept = () => page.evaluate(() => getComputedStyle(document.querySelector('#overlay .frame')).willChange);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  if (await kept() !== 'auto') problems.push(`layers are kept with the bars over the game: ${await kept()}`);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.clock.runFor(900);
  if (await kept() === 'auto') problems.push('the layers do not come back');
  await press(page, 'Închide');
  await rest();
  if (await layers() !== ',,') problems.push(`something is left behind: ${await layers()}`);
  await context.close();
});

job('carol singers once a day', async () => {
  const { page, context } = await open(390, 844, 1, { hints: false, from: 'florea' });
  const knock = async (stays) => {
    await press(page, 'No, dă!');
    await page.locator('.screen.chest.came').waitFor();
    await page.clock.runFor(stays);
    const said = await page.locator('#notch.show').filter({ hasText: 'colindătorii' }).count();
    await page.goBack();
    await page.locator('.screen.cover').waitFor();
    return said;
  };
  await page.clock.setSystemTime(new Date(2026, 11, 28, 12));
  const came = [await knock(800), await knock(5000), await knock(5000)];
  await page.reload();
  await page.locator('.screen.cover').waitFor();
  await page.clock.setSystemTime(new Date(2026, 11, 28, 20));
  came.push(await knock(5000));
  await page.clock.setSystemTime(new Date(2026, 11, 29, 12));
  came.push(await knock(5000));
  if (came.join() !== '0,1,0,0,1') problems.push(`the carol singers came ${came}`);
  await context.close();
});

// Cards are put in order after they're dealt, a wrong one says no, and what was
// closed or tapped away is gone.
job('small things', async () => {
  const { page, context } = await open(390, 844, 1, { hints: false, from: 'florea', chatter: 'tace', light: 'aprinsa', lit: 'aprinsa' });
  await page.evaluate(() => { window.moves = []; const { animate } = Element.prototype; Element.prototype.animate = function noted(steps, how) { if (this.matches('.held')) window.moves.push(how.duration); return animate.call(this, steps, how); }; });
  await press(page, 'No, dă!');
  await catHome(page);
  await page.locator('.stands.pisica').click({ clickCount: 1 });
  for (let i = 0; i < 4; i++) await page.locator('.stands.pisica').click();
  // What was said about the cat, then the notch, each until it's tapped away. In
  // winter the carol singers may knock as well, with a board of their own.
  const boards = [];
  for (let i = 0; i < 6 && await page.locator('#notch.show').count(); i++) {
    boards.push(await page.locator('#notch').textContent());
    await page.locator('#notch.show button').click();
  }
  if (boards.filter((text) => /răboj/.test(text)).length !== 1 || await page.locator('#notch.show').count()) problems.push(`the boards were: ${boards.join(' | ')}`);
  await begin(page, 'Cruce');
  await playOn(page, 'card');
  const moves = await page.evaluate(() => window.moves);
  if (!moves.some((ms) => ms > 500)) problems.push(`the hand was not put in order: ${moves}`);
  // The lamp goes out when it's touched, and is lit again.
  const lamp = page.locator('.props .lampa-sus');
  const looks = [await lamp.getAttribute('src')];
  for (let i = 0; i < 2; i++) { await lamp.click(); looks.push(await lamp.getAttribute('src')); }
  if (looks.map((src) => src.includes('stinsa')).join() !== 'false,true,false') problems.push(`the lamp looks like ${looks}`);
  await page.getByRole('button', { name: 'Pauză', exact: true }).click();
  for (const [w, h] of [[844, 390], [1366, 650], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h });
    const [plank, sound] = await page.evaluate(() => ['.btn.plaque', '.setting'].map((one) => document.querySelector(`#overlay .pause ${one}`).getBoundingClientRect().width));
    if (Math.abs(plank - sound) > 2) problems.push(`${w}x${h} the sound is ${sound} wide under planks of ${plank}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${OUT}${w}-pause.png` });
  }
  await press(page, 'Continuă');
  await page.waitForFunction(() => !document.querySelector('#parting').firstElementChild);
  await context.close();
});

// One lock of each game, as large as they come, opened with help; and the list.
job('the locks of each game', async () => {
  for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [568, 320, 1], [844, 390, 1], [1366, 650, 0]]) {
    const { page, context, look } = await open(width, height, touch, { hints: false, from: 'florea' });
    for (const at of [40, 62, 80, 88, 106]) {
      await page.evaluate(async (at) => { const { app } = await import('/js/app.js'); app.lockAt = at; app.seen = null; (await import('/js/view.js')).go('locks'); }, at);
      await page.locator('.lock-table').waitFor();
      let looked = false;
      for (let i = 0; i < 400 && !await page.locator('.opened, .stuck').count(); i++) {
        await page.clock.runFor(300);
        if (!await page.locator('.mine-card:not(.off), .lock-told .btn:not([hidden])').count()) { await page.waitForTimeout(5); continue; }
        if (!looked) { looked = true; await look(`lock-${at}`); }
        await press(page, 'Arată-mi');
        await page.evaluate(() => document.querySelector('.lock-table .advised')?.click());
      }
      if (!await page.locator('.opened').count()) problems.push(`${width}x${height}: lock ${at} does not open`);
      await look(`lock-${at}-open`);
    }
    await press(page, 'Alege');
    await look('lock-list');
    for (const name of ['Cruce', 'Șeptic', 'Șaizeci și șase']) await page.locator('#overlay .tab').getByText(name, { exact: true }).click();
    if (await page.locator('.lock-no').count() !== 24) problems.push(`${width}x${height}: the list is not whole`);
    await context.close();
  }
});

// A round put in the album from its own page, seen again and taken out; and
// the challenge of the week.
job('the album and the challenge', async () => {
  for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [568, 320, 1], [1366, 650, 0]]) {
    const { page, context, look } = await open(width, height, touch, { speed: 'iute', hints: false, from: 'florea', level: 'usor', ritual: false, rules: 'deloc' });
    await press(page, 'Partida zilei');
    await look('challenge');
    await press(page, 'Mă prind!');
    await page.locator('.screen.setup').waitFor();
    await page.evaluate(async () => { (await import('/js/flow/saved.js')).choose('septic'); (await import('/js/view.js')).go('setup'); });
    await page.locator('#app .foot .red').click();
    await playOn(page, 'round');
    await press(page, 'Cum a fost runda');
    await press(page, 'Pune în album');
    if (!await page.locator('.in-album').count()) problems.push(`${width}x${height}: it does not say that the round was kept`);
    await look('kept');
    await page.evaluate(async () => { const { app } = await import('/js/app.js'); app.leaf = 'album'; app.under = []; app.dialog = null; (await import('/js/view.js')).over('records'); });
    await look('album');
    await page.locator('.filed-one').click();
    for (let i = 0; i < 20 && await page.locator('.turner').last().isEnabled(); i++) await page.locator('.turner').last().click();
    await look('filed');
    await press(page, 'Scoate din album');
    if (await page.locator('.filed-one').count()) problems.push(`${width}x${height}: it is still in the album`);
    await context.close();
  }
});

// After a choice the sheet is the same one: a phone that draws it anew shows
// what's under it for a moment.
job('the sheet stays', async () => {
  const { page, context, look } = await open(390, 844, 1, { hints: false, from: 'florea' });
  await press(page, 'Setări');
  await page.evaluate(() => { const sheet = document.querySelector('#overlay .sheet'); window.kept = [sheet, ...['h2', '.scroll', '.foot', '.rope'].map((one) => sheet.querySelector(one))]; });
  const same = (when) => page.evaluate(() => window.kept.every((one) => one.isConnected && document.querySelector('#overlay').contains(one)) && document.querySelectorAll('#overlay .rope').length === 1).then((yes) => { if (!yes) problems.push(`the sheet is drawn anew ${when}`); });
  await page.locator('#overlay .tab').last().click();
  await same('with another leaf');
  const sound = page.locator('#overlay .acorn').first();
  for (const on of ['false', 'true']) {
    await page.evaluate(() => { window.bird = document.querySelectorAll('#overlay .setting.acorn')[1]; });
    await sound.click();
    if (await sound.getAttribute('aria-checked') !== on) problems.push('the sound does not switch');
    if (await page.locator('.volume input:disabled').count() !== (on === 'true' ? 0 : 3)) problems.push('the volumes do not go with the sound');
    if (!await page.evaluate(() => window.bird.isConnected)) problems.push('what did not change was drawn anew');
    await same('with the sound');
  }
  await look('sound');
  // Further down, a choice leaves the page where it was.
  const at = () => page.evaluate(() => document.querySelector('#overlay .scroll').scrollTop);
  await page.evaluate(() => { document.querySelector('#overlay .scroll').scrollTop = 120; });
  const was = await at();
  await page.locator('#overlay .setting .row .btn:visible').last().click();
  if (Math.abs(await at() - was) > 2) problems.push('the page jumps after a choice');
  await same('further down');
  await context.close();
});

// Between the sizes every test has: windows that are nearly square, and a map
// just wide enough for its words to have jumped to another size once.
job('sizes in between', async () => {
  for (const [width, height] of [[1024, 768], [1280, 972], [1440, 1088], [1660, 1250], [1920, 1440], [2440, 1310], [2440, 1320], [2560, 1300]]) {
    const { page, context, look } = await open(width, height, 0, { hints: false, from: 'florea' });
    await page.evaluate(async () => (await import('/js/view.js')).go('chest'));
    await look('chest');
    const [stool, drawer, left, right] = await page.evaluate(() => { const at = (one) => document.querySelector(one).getBoundingClientRect(); return [at('.stool').width, at('.drawers > *').width, at('.stool').left, innerWidth - at('.lid').right]; });
    if (stool < drawer * 0.4) problems.push(`${width}x${height}: the stool is ${Math.round(stool)} px beside a drawer of ${Math.round(drawer)}`);
    if (left < 0 || right < 0) problems.push(`${width}x${height}: ${left < 0 ? 'the stool' : 'the chest'} goes out of the window`);
    await page.evaluate(async () => (await import('/js/view.js')).open('map'));
    await look('map');
    const [face, word] = await page.evaluate(() => { const map = document.querySelector('.region-map').offsetWidth; return [document.querySelector('.face-of').offsetWidth / map, parseFloat(getComputedStyle(document.querySelector('.spot b')).fontSize) / map]; });
    if (word > 0.035 || face < 0.09) problems.push(`${width}x${height}: a word is ${word.toFixed(3)} of the map and a face ${face.toFixed(3)}`);
    await context.close();
  }
});

// On the whole screen the page is called 'full', and the glass isn't.
job('the glass on the whole screen', async () => {
  const { page, context } = await open(390, 844, 1, { hints: false, from: 'florea' });
  await page.evaluate(async () => (await import('/js/view.js')).go('chest'));
  await page.evaluate(() => document.documentElement.classList.add('full'));
  const level = async (want, when) => { await page.waitForTimeout(900); const is = await page.evaluate(() => getComputedStyle(document.querySelector('.pahar .level')).opacity); if (is !== want) problems.push(`the glass is at ${is} ${when}`); };
  await level('0', 'before anything is poured');
  await page.locator('.pours > .sticla').click();
  await level('1', 'when it is poured');
  await page.locator('.pours > .pahar').click();
  await level('0', 'when it is drunk');
  await context.close();
});

// The corn of the loading screen, stopped at each step.
job('whole kernels', async () => {
  for (const width of [320, 352, 353, 390, 1366]) {
    const { page, context } = await open(width, 640, 1, {});
    const wide = await page.evaluate(() => { const el = document.createElement('div'); el.id = 'boot'; el.innerHTML = '<div role="progressbar" style="--at: 1"><i></i></div>'; document.body.append(el); const all = el.querySelector('i').getBoundingClientRect().width; el.remove(); return all; });
    if (Math.abs(wide / 21 - Math.round(wide / 21)) > 0.01) problems.push(`${width}: ${wide / 21} kernels`);
    await context.close();
  }
});

// Beside the map another place is told about; the map itself doesn't move.
job('the map stays', async () => {
  const { page, context, look } = await open(1366, 768, 0, { hints: false, from: 'florea' });
  await page.evaluate(async () => (await import('/js/view.js')).open('map'));
  await look('beside');
  await page.evaluate(() => { window.map = document.querySelector('#overlay .country'); });
  for (const at of [3, 5, 0]) {
    await page.locator('#overlay .spot').nth(at).click();
    const [same, moving, title, name] = await page.evaluate((i) => [window.map.isConnected, window.map.getAnimations({ subtree: true }).filter((one) => !one.effect.target.closest('.spot')).map((one) => one.animationName ?? `${one.transitionProperty} of ${one.effect.target.className.baseVal ?? one.effect.target.className}`).join(), document.querySelector('.beside h3').textContent, document.querySelectorAll('#overlay .spot b')[i].textContent.replace('\n', ' ')], at);
    if (!same) problems.push('the map is drawn anew for another place');
    if (moving) problems.push(`on the map: ${moving}`);
    if (title !== name) problems.push(`${title} is told about instead of ${name}`);
  }
  // Another leaf and back.
  for (const at of [1, 2, 0]) await page.locator('#overlay .tab').nth(at).click();
  if (await page.locator('#overlay .country').count() !== 1 || await page.locator('#overlay .beside').count() !== 1) problems.push('the map is not whole after another leaf');
  await context.close();
});
