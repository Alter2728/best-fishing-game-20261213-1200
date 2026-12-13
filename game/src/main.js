// Duskline Harbor — boot, input, the frame loop, and staged screenshot scenes.
// Cast with a held key, strike on the bite, work the tension, sell the day.
import { createGame, DAY_START } from './state.js';
import { pressAction, releaseCast, splashAt, tensionCap, updateFishing } from './fishing.js';
import { drawScene } from './render.js';
import { buyBait, buyGear, hintHtml, hudHtml, paintPanelFish, panelHtml } from './ui.js';
import { BAITS, SPECIES, SPOTS } from './fish-data.js';
import { seedFromUrl } from './rng.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudEl = document.getElementById('hud');
const hintEl = document.getElementById('hint');
const panelEl = document.getElementById('panel');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let G = createGame(seedFromUrl());
let held = false;
let lastHud = '', lastPanel = '', lastHint = '';

function playEvents(events) {
  for (const e of events) {
    if (e === 'cast') sfx.cast();
    else if (e === 'splash') sfx.splash();
    else if (e === 'nibble') sfx.ui();
    else if (e === 'bite') sfx.bite();
    else if (e === 'hook') sfx.hook(false);
    else if (e === 'hookPerfect') { sfx.hook(true); G.toast = 'PERFECT HOOK!'; G.toastT = 1.4; }
    else if (e === 'reelTick') sfx.reelTick();
    else if (e === 'surge') sfx.surge();
    else if (e === 'snap') sfx.snap();
    else if (e === 'escape') sfx.escape();
    else if (e === 'catch') { sfx.catchFish(G.lastCatch ? G.lastCatch.species.rarity : 0); sfx.coin(); }
    else if (e === 'quest') sfx.quest();
    else if (e === 'bell') sfx.bell();
    else if (e === 'denied') sfx.escape();
  }
}

function startDay() {
  G.screen = 'play'; G.overlay = null; G.phase = 'idle';
  G.message = 'Hold SPACE to charge your cast.';
  sfx.bell();
}
function newDay() {
  const keep = { coins: G.coins, gear: G.gear, log: G.log, baitStock: G.baitStock, best: G.best, day: G.day + 1 };
  const seed = G.seed + keep.day * 7919;
  G = createGame(seed);
  Object.assign(G, keep);
  startDay();
}

function doAction(action, id) {
  sfx.ui();
  if (action === 'start') startDay();
  else if (action === 'newday') newDay();
  else if (action === 'close') G.overlay = null;
  else if (action === 'shop') { G.overlay = 'shop'; if (G.phase === 'caught') { G.phase = 'idle'; G.lastCatch = null; } }
  else if (action === 'log') { G.overlay = 'log'; if (G.phase === 'caught') { G.phase = 'idle'; G.lastCatch = null; } }
  else if (action === 'help') G.overlay = 'help';
  else if (action === 'mute') { G.muted = !G.muted; setMuted(G.muted); }
  else if (action === 'continue') { G.phase = 'idle'; G.lastCatch = null; }
  else if (action === 'spot' && G.phase === 'idle') { G.spot = id; G.toast = SPOTS.find((s) => s.id === id).name; G.toastT = 1.4; }
  else if (action === 'bait' && G.phase === 'idle') G.bait = id;
  else if (action === 'buy-gear') { if (buyGear(G, id)) sfx.coin(); }
  else if (action === 'buy-bait') { if (buyBait(G, id)) sfx.coin(); }
}
document.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-action]');
  if (btn) doAction(btn.dataset.action, btn.dataset.id);
});

function press() {
  if (G.screen === 'title') { startDay(); return; }
  if (G.screen === 'dayend') { newDay(); return; }
  if (G.overlay) return;
  const events = [];
  const r = pressAction(G, events);
  if (r) events.push(r);
  playEvents(events);
}
function release() {
  const r = releaseCast(G);
  if (r) playEvents([r]);
}

window.addEventListener('keydown', (ev) => {
  if (ev.repeat) return;
  const k = ev.code;
  if (k === 'Space' || k === 'Enter') {
    ev.preventDefault();
    if (k === 'Space') { held = true; press(); }
    else if (G.screen !== 'play' || G.overlay) press();
    else { held = true; press(); }
  } else if (k === 'Escape') G.overlay = null;
  else if (k === 'KeyM') doAction('mute');
  else if (G.screen === 'play') {
    if (k === 'KeyB') G.overlay = G.overlay === 'shop' ? null : 'shop';
    else if (k === 'KeyL') G.overlay = G.overlay === 'log' ? null : 'log';
    else if (k === 'KeyH') G.overlay = G.overlay === 'help' ? null : 'help';
    else if (k === 'KeyP') G.overlay = G.overlay === 'pause' ? null : 'pause';
    else if (k === 'KeyQ' && G.phase === 'idle') {
      const i = BAITS.findIndex((b) => b.id === G.bait);
      G.bait = BAITS[(i + 1) % BAITS.length].id;
      G.toast = `Bait: ${BAITS[(i + 1) % BAITS.length].name}`; G.toastT = 1.2; sfx.ui();
    } else if (['Digit1', 'Digit2', 'Digit3'].includes(k) && G.phase === 'idle') {
      doAction('spot', SPOTS[Number(k.slice(-1)) - 1].id);
    }
  }
});
window.addEventListener('keyup', (ev) => {
  if (ev.code === 'Space' || ev.code === 'Enter') { held = false; release(); }
});
canvas.addEventListener('pointerdown', (ev) => { ev.preventDefault(); held = true; press(); });
window.addEventListener('pointerup', () => { if (held) { held = false; release(); } });

// ---- staged scenes for screenshots (?shot=cover|catch|shop|log) ----
function stageShot(name) {
  const byId = (id) => SPECIES.find((s) => s.id === id);
  G.screen = 'play'; G.coins = 214; G.earnedToday = 186;
  G.gear = { rod: 2, line: 2, reel: 1, lantern: 2 };
  G.baitStock = { worm: 8, lure: 4, shrimp: 2 };
  const caught = [
    ['perch', 0.72, 14], ['mackerel', 1.05, 19], ['trout', 1.44, 41],
    ['koi', 1.9, 88], ['catfish', 2.6, 47], ['cod', 2.2, 44],
  ];
  G.catches = caught.map(([id, kg, coins], i) => ({ speciesId: id, kg, coins, clock: 420 + i * 80, spot: i > 3 ? 'deep' : 'pier' }));
  for (const c of G.catches) {
    const e = G.log[c.speciesId] || { count: 0, bestKg: 0 };
    e.count++; e.bestKg = Math.max(e.bestKg, c.kg); G.log[c.speciesId] = e;
  }
  G.quests[0].done = true;
  if (name === 'cover') {
    G.clock = 17 * 60 + 52; G.spot = 'deep'; G.bait = 'lure';
    const sp = byId('marlin');
    G.phase = 'reeling'; G.castZone = 2;
    G.hooked = {
      species: sp, kg: 14.6, coins: 412, distance: 9.4, startDistance: 27,
      tension: tensionCap(G) * 0.68, stamina: 70, maxStamina: 145,
      surge: 0, surgeWarn: 0, nextSurge: 9, slack: 0, perfect: true,
      x: 742, y: 478, leap: 0.52, leapT: 9,
    };
    G.toast = 'PERFECT HOOK!'; G.toastT = 99;
    splashAt(G, 742, 446, 26); splashAt(G, 690, 446, 14);
  } else if (name === 'catch') {
    G.clock = 17 * 60 + 20; G.spot = 'pier'; G.bait = 'shrimp';
    const sp = byId('koi');
    G.phase = 'caught'; G.newSpecies = true;
    G.lastCatch = { speciesId: 'koi', species: sp, kg: 1.9, coins: 88, clock: G.clock, spot: 'pier', perfect: true };
  } else if (name === 'shop') {
    G.clock = 13 * 60 + 10; G.overlay = 'shop';
  } else if (name === 'log') {
    G.clock = 16 * 60 + 40; G.overlay = 'log';
    for (const [id, kg] of [['minnow', 0.22], ['roach', 0.5], ['pike', 3.1], ['eel', 1.6], ['moonfish', 2.8]]) {
      G.log[id] = { count: 2, bestKg: kg };
    }
  }
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) G.time += dt * 0.25; // frozen tableau, water still shimmers
  else if (G.screen === 'play' && !G.overlay) playEvents(updateFishing(G, dt, held));
  else G.time += dt;
  drawScene(ctx, G);
  const hud = hudHtml(G);
  if (hud !== lastHud) { hudEl.innerHTML = hud; lastHud = hud; }
  const hint = hintHtml(G);
  if (hint !== lastHint) { hintEl.innerHTML = hint; lastHint = hint; }
  const panel = panelHtml(G);
  if (panel !== lastPanel) {
    panelEl.innerHTML = panel;
    panelEl.className = panel ? 'show' : '';
    lastPanel = panel;
    if (panel) paintPanelFish(panelEl, G);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks (also handy in the console): window.__game.G, .press(), .release()
window.__game = {
  get G() { return G; },
  press, release, doAction,
  setHeld(v) { held = v; },
  screen: () => G.screen,
  isMuted,
};
