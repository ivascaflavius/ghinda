// Every screen at every size, in both languages.
import { ADDRESS, begin, browser, catHome, job, open, playOn, press, problems, SIZES, wait } from './harness.mjs';

for (const [width, height, touch] of SIZES) {
  job(`${width}x${height}`, async () => {
    const { page, context, look } = await open(width, height, touch, { chatter: 'slobod', light: ['zi', 'aprinsa', 'stinsa'][SIZES.findIndex(([w]) => w === width) % 3] });
    await look('cover');
    for (const name of ['Cum se joacă', 'Setări', 'Despre']) { await press(page, name); await look(name); if (name === 'Setări') for (const part of ['Înfățișare', 'Sunet și vorbă', 'La masă']) { await press(page, part); await look(part); } await press(page, 'Închide'); }
    await press(page, 'Partida zilei'); await look('daily'); await press(page, 'Închide');
    await press(page, 'Despre'); await press(page, 'De știut'); await look('note'); await press(page, 'Închide'); const wide = await page.locator('#overlay :is(.newer, .to-history) > .btn').evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().width))); if (new Set(wide).size !== 1) problems.push(`${width}x${height} the last buttons in About are ${wide} wide`); await press(page, 'Istoricul versiunilor'); await look('history'); await press(page, 'Închide'); await press(page, 'Locuri și oameni'); await look('region'); if (await page.locator('#overlay .tab').count() !== 3) problems.push(`${width}x${height} the places are not a leaf of the map`); await press(page, 'Închide'); await press(page, 'Închide');
    await press(page, 'No, dă!');
    await look('origin');
    await page.locator('.spot').nth(4).click();
    await look('looks');
    await press(page, 'No, dă!');
    await look('chest');
    for (const [name, options] of [['Cruce', ['patru, pe echipe']], ['Cruce', ['doi']], ['Cruce', ['trei']], ['Șeptic', ['patru, pe echipe']], ['Șeptic', ['trei']], ['Șeptic', ['doi']], ['Șaizeci și șase', []], ['Șeptic american', ['patru']], ['Șeptic american', ['trei']], ['Douăzeci și unu', ['patru']], ['Minți!', ['patru']], ['Popa', []]]) {
      const label = `${name}${options[0] ?? ''}`.slice(0, 10);
      await begin(page, name, look, options);
      await playOn(page, 'round', (what) => look(`${label}-${what}`));
      await page.goBack();
      await press(page, 'La ladă');
    }
    await look('chest-going');
    // What's on the chest can be seen everywhere but on the lowest screens, and the stool is no toy beside it.
    await catHome(page);
    const kept = await page.evaluate(() => { const [cat, stool, drawer] = ['.on-lid .pisica', '.stool', '.drawer'].map((one) => document.querySelector(one).getBoundingClientRect()); return [cat.width, cat.top, stool.width / drawer.width]; });
    if (!(width > height && width < 700) && (!kept[0] || kept[1] < -4)) problems.push(`${width}x${height} the cat is not on the chest: ${kept}`);
    if (width >= 1200 && kept[2] < 0.6) problems.push(`${width}x${height} the stool is too small: ${kept}`);
    await press(page, 'Recorduri'); await look('records'); await page.locator('#overlay .sheet').getByText('Răbojul').click(); await look('tally'); await press(page, 'Închide');
    await press(page, 'Harta');
    await look('map');
    await page.locator('.spot').nth(2).click();
    await look('visit');
    // On a large screen it's on the page beside the map instead.
    if (await page.locator('.sheet.visit').count()) await press(page, 'Închide'); else if (width < 1200) problems.push(`${width}x${height} the place doesn't open`);
    for (const leaf of ['Locuri', 'Vorbe']) { await press(page, leaf); await look(leaf); if (leaf === 'Locuri') { await press(page, 'Sudul Ardealului'); await look('land'); if (await page.locator('.lands li').count() !== 3 || await page.locator('.tour .exhibit').count() !== 6) problems.push(`${width}x${height} something is missing on Hans's page`); } }
    await context.close();
  });
}

// The other language, as far as it goes: the start, the dialogs and a round of Cruce.
for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [568, 320, 1], [780, 360, 1], [744, 1133, 1], [1366, 650, 0]]) {
  job(`English ${width}x${height}`, async () => {
    const { page, context, look } = await open(width, height, touch, { language: 'en', hints: false, from: 'hans' });
    await look('en-cover');
    if (await page.evaluate(() => document.documentElement.lang) !== 'en') problems.push('the page does not say it is in English');
    for (const name of ['How to play', 'Settings', 'About']) { await press(page, name); await look(`en-${name}`); if (name === 'Settings') for (const part of ['Looks', 'Sound & talk']) { await press(page, part); await look(`en-${part}`); } await press(page, 'Close'); }
    await press(page, 'Game of the day'); await look('en-daily'); await press(page, 'Close');
    await press(page, 'No, dă!'); await look('en-chest');
    await press(page, 'Cruce'); await look('en-setup');
    await page.locator('#app .foot .red').click();
    await playOn(page, 'round', (what) => look(`en-${what}`));
    await look('en-round');
    await page.goBack();
    await look('en-paused');
    await press(page, 'To the chest');
    for (const name of ['Șeptic', 'Șaizeci și șase', 'Șeptic american', 'Douăzeci și unu', 'Minți!', 'Popa prostu']) {
      if (name === 'Popa prostu') await page.locator('.stool .sit').click(); else await press(page, name);
      const label = `en-${name.replaceAll(' ', '_')}`;
      await look(`${label}-setup`);
      await page.locator('#app .foot .red').click();
      await playOn(page, 'round', (what) => look(`${label}-${what}`));
      await page.goBack();
      await press(page, 'To the chest');
    }
    await press(page, 'Records'); await look('en-records'); await page.locator('#overlay .tab').nth(1).click(); await look('en-tally'); await press(page, 'Close');
    await press(page, 'Map'); await look('en-map');
    for (const leaf of ['Places', 'Words']) { await press(page, leaf); await look(`en-${leaf}`); }
    await press(page, 'Close');
    await page.goBack();
    await press(page, 'Română');
    await page.getByRole('button', { name: 'Setări', exact: true }).waitFor();
    await context.close();
  });
}
// Chrome and Windows both have a setting for larger letters. What's written on a
// picture has to stay on it.
job('very large letters', async () => {
  const { page, context } = await open(1138, 565, false);
  await page.evaluate(() => { document.documentElement.style.fontSize = '24px'; });
  const off = () => page.evaluate(() => [...document.querySelectorAll('.sheet-of, .calendar')].filter((leaf) => {
    const { height } = leaf.querySelector('img').getBoundingClientRect();
    const letters = parseFloat(leaf.matches('.sheet-of') ? getComputedStyle(leaf, '::after').fontSize : getComputedStyle(leaf.querySelector('b')).fontSize);
    return letters > height * 0.45;
  }).map((leaf) => leaf.className));
  const bad = await off();
  await page.getByRole('button', { name: 'Partida zilei' }).click();
  await page.locator('.calendar').waitFor();
  bad.push(...await off());
  if (bad.length) problems.push(`very large letters: the day does not fit on ${bad.join(', ')}`);
  await context.close();
});
job('the first language', async () => {
  for (const [locale, timezoneId, wanted] of [['en-GB', 'Europe/London', 'en'], ['en-US', 'Europe/Bucharest', 'ro'], ['ro-RO', 'Europe/Rome', 'ro'], ['de-DE', 'Europe/Berlin', 'en']]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale, timezoneId });
    const page = await context.newPage();
    await page.goto(ADDRESS);
    await page.locator('.screen.cover').waitFor();
    const lang = await page.evaluate(() => document.documentElement.lang);
    if (lang !== wanted) problems.push(`${locale} in ${timezoneId} gets ${lang}`);
    await context.close();
  }
});

// Over the whole screen, where the clock and the battery are the game's to show
// and nothing may be under them.
for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1133, 744]]) {
  job(`${w}x${h} the whole screen`, async () => {
    const { page, context, look } = await open(w, h, 1, { hints: false, from: 'florea' });
    const clear = async (name) => {
      await look(`full-${name}`);
      const under = await page.evaluate(() => {
        const line = document.getElementById('topline').getBoundingClientRect();
        if (!line.height) return ['the clock is not there'];
        return [...document.querySelectorAll('button, .slate, .box, .seat.top .name')].filter((el) => !el.closest('[inert], .scroll, #notch:not(.show)') && el.getClientRects().length && el.getBoundingClientRect().top + 1 < line.bottom).map((el) => `${el.textContent || el.ariaLabel} is under the clock`);
      });
      under.forEach((one) => problems.push(`${w}x${h} full-${name}: ${one}`));
    };
    await press(page, 'Setări');
    await page.getByRole('button', { name: 'Înfățișare' }).click();
    await page.getByRole('switch', { name: 'Pe tot ecranul' }).click();
    await page.waitForFunction(() => document.fullscreenElement && document.documentElement.classList.contains('full'));
    await page.setViewportSize({ width: w, height: h });
    if (!/^\d\d:\d\d$/.test(await page.locator('#clock').textContent())) problems.push('the clock is wrong');
    await clear('settings');
    await press(page, 'Închide');
    await clear('cover');
    await press(page, 'No, dă!');
    await clear('chest');
    await begin(page, 'Cruce');
    await wait(page);
    await clear('table');
    await page.evaluate(() => document.exitFullscreen());
    await page.waitForFunction(() => !document.documentElement.classList.contains('full'));
    // The next time it's asked for at the first touch.
    await page.reload();
    await page.locator('#app h1, #app .menu').first().waitFor();
    await page.mouse.click(5, 5);
    await page.waitForFunction(() => document.fullscreenElement);
    // The button by the title says so, and leaves it.
    await page.locator(".full-toggle[aria-pressed='true']").click();
    await page.locator(".full-toggle[aria-pressed='false']").waitFor();
    if (await page.evaluate(() => !!document.fullscreenElement)) problems.push('the button does not leave the whole screen');
    await context.close();
  });
}
