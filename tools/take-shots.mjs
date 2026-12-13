// Live playtest + deterministic screenshots for Duskline Harbor (Playwright).
// Serves game/ with the repo's serve.ts, plays a real day with keyboard and
// mouse (title -> help -> cast -> bite -> tension reel -> catch -> shop ->
// log -> pause -> day end -> new day), then renders shots.json into
// screenshots/ as 1280x720 JPEG. Run: node tools/take-shots.mjs
import { chromium } from '/home/hatch/workspace/makefun/token-radar-01-shots-tmp/node_modules/playwright-core/index.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const PORT = 8941;
const SHELL = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: repo, stdio: 'ignore' });
  await sleep(1200);
  const browser = await chromium.launch({ executablePath: SHELL, args: ['--no-sandbox'] });
  const failures = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const consoleErrors = [], external = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    page.on('request', (req) => {
      const u = req.url();
      if (!u.startsWith(`http://localhost:${PORT}`) && !u.startsWith('data:')) external.push(u);
    });
    const check = async (label, fn, arg) => {
      const ok = await page.evaluate(fn, arg);
      console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
      if (!ok) failures.push(label);
      return ok;
    };
    const phase = () => page.evaluate(() => window.__game.G.phase);
    const waitPhase = async (want, timeout = 15000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) {
        if ((await phase()) === want) return true;
        await sleep(90);
      }
      return false;
    };

    await page.goto(`http://localhost:${PORT}/?seed=20261213`, { waitUntil: 'load' });
    await sleep(700);
    await check('title screen shows', () => window.__game.screen() === 'title' &&
      document.querySelector('#panel').textContent.includes('DUSKLINE'));
    await page.keyboard.press('Enter'); await sleep(300);
    await check('Enter starts the day at 06:00-ish', () => window.__game.screen() === 'play' &&
      window.__game.G.phase === 'idle' && window.__game.G.clock >= 360);
    await page.keyboard.press('KeyH'); await sleep(200);
    await check('H opens help', () => window.__game.G.overlay === 'help');
    await page.keyboard.press('Escape'); await sleep(150);
    await page.keyboard.press('Digit3'); await sleep(150);
    await check('3 moves to Deep Channel', () => window.__game.G.spot === 'deep');
    await page.keyboard.press('Digit1'); await sleep(150);
    await page.keyboard.press('KeyQ'); await sleep(150);
    await check('Q cycles bait to lure', () => window.__game.G.bait === 'lure');
    await page.keyboard.press('KeyQ'); await page.keyboard.press('KeyQ'); await sleep(150);
    await check('Q cycles back to worm', () => window.__game.G.bait === 'worm');

    // Fish until a catch is landed (a snap/escape just means cast again).
    let landed = false, sawBite = false, sawReel = false, casts = 0;
    while (!landed && casts < 8) {
      casts++;
      await waitPhase('idle', 6000);
      await page.keyboard.down('Space');
      await sleep(620); // charge into mid/far water
      await page.keyboard.up('Space');
      if (!(await waitPhase('waiting', 4000))) { console.log('  cast did not reach waiting'); continue; }
      if (!(await waitPhase('bite', 14000))) { console.log('  no bite this cast'); continue; }
      sawBite = true;
      await page.keyboard.press('Space'); // strike
      await sleep(250);
      if ((await phase()) !== 'reeling') { console.log('  strike missed'); continue; }
      sawReel = true;
      let holding = false;
      const t0 = Date.now();
      while (Date.now() - t0 < 45000) {
        const st = await page.evaluate(() => {
          const G = window.__game.G;
          if (G.phase !== 'reeling') return { phase: G.phase };
          const cap = 100 + G.gear.line * 20 + G.gear.rod * 7;
          return { phase: G.phase, frac: G.hooked.tension / cap, surge: G.hooked.surge, warn: G.hooked.surgeWarn };
        });
        if (st.phase === 'caught') { landed = true; break; }
        if (st.phase !== 'reeling') break;
        const shouldHold = st.surge <= 0 && (st.warn > 0 ? st.frac < 0.45 : st.frac < 0.78);
        if (shouldHold && !holding) { await page.keyboard.down('Space'); holding = true; }
        if (!shouldHold && holding) { await page.keyboard.up('Space'); holding = false; }
        await sleep(110);
      }
      if (holding) await page.keyboard.up('Space');
      await sleep(400);
      console.log(`  cast ${casts} outcome phase=${await phase()} catches=${await page.evaluate(() => window.__game.G.catches.length)}`);
    }
    console.log(`  casts used: ${casts}`);
    if (!sawBite) failures.push('bite seen');
    if (!sawReel) failures.push('reeling seen');
    console.log(`${sawBite ? 'PASS' : 'FAIL'} bite seen · ${sawReel ? 'PASS' : 'FAIL'} reeling seen`);
    await check('a fish was landed and counted', () => window.__game.G.catches.length >= 1 &&
      window.__game.G.phase === 'caught' && window.__game.G.earnedToday > 0);
    await check('catch card shows species + coins', () =>
      document.querySelector('#panel').textContent.includes('Sold for'));
    const coinsBefore = await page.evaluate(() => window.__game.G.coins);
    await page.click('#panel [data-action="shop"]'); await sleep(300);
    await check('shop opens from catch card', () => window.__game.G.overlay === 'shop');
    await page.evaluate(() => { window.__game.G.coins += 200; });
    await page.click('[data-action="buy-gear"][data-id="line"]'); await sleep(250);
    await check('buying line upgrade works', () => window.__game.G.gear.line === 1);
    await page.click('[data-action="buy-bait"][data-id="shrimp"]'); await sleep(250);
    await check('buying bait works', () => window.__game.G.baitStock.shrimp >= 6);
    await page.keyboard.press('Escape'); await sleep(200);
    await page.keyboard.press('KeyL'); await sleep(300);
    await check('log shows species + quests', () => window.__game.G.overlay === 'log' &&
      document.querySelector('#panel').textContent.includes('Catch') &&
      document.querySelector('#panel').textContent.includes('quests'));
    await page.keyboard.press('Escape'); await sleep(150);
    await page.keyboard.press('KeyP'); await sleep(200);
    await check('P pauses', () => window.__game.G.overlay === 'pause');
    await page.keyboard.press('Escape'); await sleep(150);
    await page.keyboard.press('KeyM'); await sleep(150);
    await check('M mutes', () => window.__game.G.muted === true);
    await page.keyboard.press('KeyM'); await sleep(150);
    console.log(`  coins before shop top-up: ${coinsBefore}`);
    // Run the clock to closing time.
    await page.evaluate(() => { window.__game.G.clock = 18 * 60 + 59.7; window.__game.G.phase = 'idle'; });
    await sleep(2500);
    await check('day ends with ledger', () => window.__game.screen() === 'dayend' &&
      document.querySelector('#panel').textContent.includes("day's worth"));
    await page.keyboard.press('Enter'); await sleep(400);
    await check('Enter starts a new day, gear/log kept', () => window.__game.screen() === 'play' &&
      window.__game.G.gear.line === 1 && Object.keys(window.__game.G.log).length >= 1 &&
      window.__game.G.catches.length === 0);

    if (consoleErrors.length) { failures.push('console errors: ' + consoleErrors.join(' | ')); console.log('FAIL console errors', consoleErrors); }
    else console.log('PASS zero console errors');
    if (external.length) { failures.push('external requests'); console.log('FAIL external requests', external); }
    else console.log('PASS zero external requests');

    // Screenshots from staged scenes.
    for (const shot of shots) {
      await page.goto(`http://localhost:${PORT}/${shot.query}`, { waitUntil: 'load' });
      await sleep(900);
      await page.screenshot({ path: join(repo, 'screenshots', shot.name), type: 'jpeg', quality: 82 });
      const bytes = statSync(join(repo, 'screenshots', shot.name)).size;
      console.log(`SHOT ${shot.name} ${bytes} bytes`);
      if (bytes > 262144) failures.push(`${shot.name} over 256KiB`);
    }
  } finally {
    await browser.close();
    server.kill();
  }
  if (failures.length) { console.log('FAILURES:', failures.join('; ')); process.exit(1); }
  console.log('ALL PLAYTEST CHECKS PASSED');
}
main().catch((e) => { console.error(e); process.exit(1); });
