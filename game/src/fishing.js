// The cast → bite → reel loop. Pure logic over game state; render.js draws it,
// main.js feeds it input and plays the sounds its events name.
import { SPECIES, RARITY, WEATHERS } from './fish-data.js';
import { DAY_END, DAY_SECONDS, DAY_START, baitOf, checkQuests, dayPart, newShadow, saveBest } from './state.js';

export const WORLD = { W: 1280, H: 720, waterY: 438, pierEndX: 352, deckY: 402 };
export const ZONE_NAMES = ['Near', 'Mid-water', 'Far'];

export function tensionCap(G) { return 100 + G.gear.line * 20 + G.gear.rod * 7; }
export function bobberXFor(power) { return 500 + power * 6.9; } // 500..1190
export function zoneFor(power) { return power < 36 ? 0 : power < 72 ? 1 : 2; }

export function startCharge(G) {
  if (G.phase !== 'idle') return null;
  if (G.baitStock[G.bait] <= 0) { G.message = `Out of ${baitOf(G).name}! Press B for the shop.`; return 'denied'; }
  G.phase = 'charging'; G.power = 0; G.powerDir = 1;
  G.message = 'Release to cast — farther water, bigger fish.';
  return null;
}

export function releaseCast(G) {
  if (G.phase !== 'charging') return null;
  G.baitStock[G.bait]--;
  G.castZone = zoneFor(G.power);
  G.phase = 'casting'; G.castT = 0;
  G.bobber = { x: 372, y: 300, tx: bobberXFor(G.power), ty: WORLD.waterY + 26 + G.castZone * 34, dip: 0 };
  G.message = `${ZONE_NAMES[G.castZone]} cast… watch the bobber.`;
  return 'cast';
}

function pickSpecies(G) {
  const part = dayPart(G), bait = baitOf(G);
  const rareBoost = bait.rareBoost + G.weather.rare + (part === 'dusk' ? G.gear.lantern * 0.35 : 0);
  const weights = SPECIES.map((s) => {
    if (!s.spots.includes(G.spot)) return 0;
    let w = [100, 40, 14, 4.5, 1.1][s.rarity];
    if (s.rarity >= 2) w *= 1 + rareBoost * (s.rarity - 1);
    if (s.zone === G.castZone) w *= 2.6; else if (Math.abs(s.zone - G.castZone) === 1) w *= 0.55; else w *= 0.16;
    if (s.time === part) w *= 2.1; else if (s.time !== 'any') w *= 0.45;
    if (G.bait === 'lure' && (s.id === 'pike' || s.id === 'marlin' || s.id === 'mackerel')) w *= 2;
    if (G.bait === 'shrimp' && part === 'dusk' && s.rarity >= 2) w *= 1.8;
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0), roll = G.rng.next() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}

function scheduleBite(G) {
  const speed = baitOf(G).biteSpeed * G.weather.bite;
  G.biteTimer = G.rng.range(2.2, 6.5) / speed;
  G.nibbles = G.rng.int(0, 2);
}

function hookFish(G, events) {
  const sp = pickSpecies(G);
  const kg = +(sp.kg[0] + Math.pow(G.rng.next(), 1.6) * (sp.kg[1] - sp.kg[0])).toFixed(2);
  const coins = Math.max(1, Math.round(sp.base * RARITY[sp.rarity].mult * (0.55 + kg / sp.kg[1])));
  const perfect = G.biteWindow > 0.55;
  G.hookGrade = perfect ? 'PERFECT HOOK!' : 'Hooked!';
  G.hooked = {
    species: sp, kg, coins,
    distance: 13 + G.castZone * 6 + sp.strength * 2.5, startDistance: 13 + G.castZone * 6 + sp.strength * 2.5,
    tension: 34, stamina: 55 + sp.strength * 30, maxStamina: 55 + sp.strength * 30,
    surge: 0, surgeWarn: 0, nextSurge: G.rng.range(1.6, 3.2), slack: 0, perfect,
    x: G.bobber.x, y: G.bobber.y + 30, leap: 0, leapT: G.rng.range(1, 2.4),
  };
  G.phase = 'reeling';
  G.message = 'HOLD to reel. Ease off when it surges — red tension snaps the line!';
  events.push(perfect ? 'hookPerfect' : 'hook');
}

function landFish(G, events) {
  const h = G.hooked;
  const rec = { speciesId: h.species.id, kg: h.kg, coins: h.coins, clock: G.clock, spot: G.spot };
  G.catches.push(rec);
  G.coins += h.coins; G.earnedToday += h.coins;
  G.newSpecies = !G.log[h.species.id];
  const entry = G.log[h.species.id] || { count: 0, bestKg: 0 };
  entry.count++; entry.bestKg = Math.max(entry.bestKg, h.kg);
  G.log[h.species.id] = entry;
  G.lastCatch = { ...rec, species: h.species, perfect: h.perfect };
  G.hooked = null; G.bobber = null; G.phase = 'caught';
  G.message = 'Press SPACE to cast again.';
  events.push('catch');
  for (const q of checkQuests(G)) { events.push('quest'); G.toast = `Quest done: ${q.text}  +${q.reward} coins`; G.toastT = 3.2; }
}

function loseFish(G, events, kind) {
  G.hooked = null; G.bobber = null; G.phase = 'toast'; G.toastT = 1.6;
  G.toast = kind === 'snap' ? 'SNAP! The line broke…' : 'It shook the hook and vanished.';
  G.message = 'Hold SPACE to cast again.';
  events.push(kind);
}

export function pressAction(G, events) {
  if (G.phase === 'idle') return startCharge(G);
  if (G.phase === 'bite') { hookFish(G, events); return null; }
  if (G.phase === 'waiting') { // reel in early, bait is gone
    G.phase = 'toast'; G.toastT = 0.9; G.toast = 'Reeled in empty.'; G.bobber = null;
    G.message = 'Hold SPACE to cast again.';
    return null;
  }
  if (G.phase === 'caught') { G.phase = 'idle'; G.lastCatch = null; return startCharge(G); }
  return null;
}

export function updateFishing(G, dt, held) {
  const events = [];
  G.time += dt;
  // The harbour clock and weather run while you fish (not in menus).
  if (G.screen === 'play' && !G.overlay) {
    G.clock += dt * (DAY_END - DAY_START) / DAY_SECONDS;
    G.weatherTimer += dt;
    if (G.weatherTimer > 55) {
      G.weatherTimer = 0;
      G.weather = G.rng.pick(WEATHERS);
      G.toast = `Weather turns: ${G.weather.name}`; G.toastT = Math.max(G.toastT, 2.2);
    }
    if (G.clock >= DAY_END && (G.phase === 'idle' || G.phase === 'toast')) endDay(G, events);
  }
  if (G.toastT > 0) G.toastT -= dt;

  // Ambient fish shadows drift; a curious one noses toward the bobber.
  for (const s of G.shadows) {
    s.phase += dt * 3;
    if (G.bobber && (G.phase === 'waiting' || G.phase === 'bite')) {
      const dx = G.bobber.x - s.x;
      if (Math.abs(dx) < 260) { s.x += Math.sign(dx) * dt * 26; s.curious = 1; }
      else { s.x += s.v * dt; s.curious = 0; }
    } else s.x += s.v * dt;
    if (s.x < 390) s.v = Math.abs(s.v);
    if (s.x > 1260) s.v = -Math.abs(s.v);
  }
  for (const r of G.ripples) { r.r += dt * 46; r.a -= dt * 0.55; }
  G.ripples = G.ripples.filter((r) => r.a > 0);
  for (const p of G.splash) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt; }
  G.splash = G.splash.filter((p) => p.life > 0 && p.y < WORLD.waterY + 90);

  switch (G.phase) {
    case 'charging': {
      G.power += G.powerDir * dt * (86 + G.gear.rod * 7);
      if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      break;
    }
    case 'casting': {
      G.castT += dt * 1.5;
      const t = Math.min(1, G.castT), b = G.bobber;
      b.x = 372 + (b.tx - 372) * t;
      b.y = 300 + (b.ty - 300) * t - Math.sin(t * Math.PI) * 150;
      if (t >= 1) {
        G.phase = 'waiting'; b.y = b.ty; scheduleBite(G);
        splashAt(G, b.x, WORLD.waterY + 8, 14); events.push('splash');
      }
      break;
    }
    case 'waiting': {
      const b = G.bobber;
      b.dip = Math.max(0, b.dip - dt * 3);
      G.biteTimer -= dt;
      if (G.nibbles > 0 && G.biteTimer < G.nibbles * 1.1 && G.biteTimer > 0.4) {
        if (b.dip === 0) { b.dip = 0.55; rippleAt(G, b.x); events.push('nibble'); }
        if (G.biteTimer < (G.nibbles - 1) * 1.1 + 0.4) G.nibbles--;
      }
      if (G.rng.chance(dt * 0.5)) rippleAt(G, b.x + G.rng.range(-30, 30));
      if (G.biteTimer <= 0) {
        G.phase = 'bite'; G.biteWindow = 0.95; b.dip = 1;
        splashAt(G, b.x, WORLD.waterY + 6, 20); events.push('bite');
        G.message = 'BITE! Press SPACE / click NOW!';
      }
      break;
    }
    case 'bite': {
      G.biteWindow -= dt;
      G.bobber.dip = 1;
      if (G.biteWindow <= 0) {
        G.phase = 'toast'; G.toastT = 1.5; G.toast = 'Too slow — it took the bait.';
        G.bobber = null; G.message = 'Hold SPACE to cast again.'; events.push('escape');
      }
      break;
    }
    case 'reeling': {
      const h = G.hooked, cap = tensionCap(G);
      const tired = h.stamina < h.maxStamina * 0.35 ? 0.62 : 1;
      h.nextSurge -= dt;
      if (h.nextSurge <= 0 && h.surge <= 0 && h.surgeWarn <= 0) { h.surgeWarn = 0.55; events.push('surgeWarn'); }
      if (h.surgeWarn > 0) { h.surgeWarn -= dt; if (h.surgeWarn <= 0) { h.surge = G.rng.range(0.8, 1.4); events.push('surge'); } }
      if (h.surge > 0) h.surge -= dt;
      const surging = h.surge > 0;
      if (held) {
        const reelSpeed = (3.4 + G.gear.reel * 0.95) * (h.perfect ? 1.18 : 1) * (surging ? 0.35 : 1);
        h.distance -= reelSpeed * dt * (1.25 - h.species.strength * 0.13);
        h.tension += dt * (13 + h.species.strength * 10) * tired * (surging ? 2.5 : 1);
        if (G.rng.chance(dt * 9)) events.push('reelTick');
      } else {
        h.tension -= dt * 46;
        if (surging) h.distance += dt * h.species.strength * 1.15;
        else h.distance += dt * 0.22; // it drifts back a little
      }
      h.tension = Math.max(0, h.tension);
      const frac = h.tension / cap;
      if (frac > 0.32 && frac < 0.86) h.stamina -= dt * (7 + frac * 9);
      else if (frac >= 0.86) h.stamina -= dt * 4;
      h.slack = frac < 0.07 ? h.slack + dt : 0;
      // The fish swims toward the pier as distance closes; it leaps when close.
      const closeness = 1 - h.distance / h.startDistance;
      h.x = 1160 - closeness * 760 + Math.sin(G.time * 2.2) * 16;
      h.y = WORLD.waterY + 66 - closeness * 26;
      h.leapT -= dt;
      if (h.leapT <= 0 && closeness > 0.45) { h.leap = 1; h.leapT = G.rng.range(1.4, 3); splashAt(G, h.x, WORLD.waterY + 6, 16); events.push('splash'); }
      if (h.leap > 0) h.leap = Math.max(0, h.leap - dt * 1.5);
      if (G.rng.chance(dt * 6)) rippleAt(G, h.x);
      if (h.tension >= cap) loseFish(G, events, 'snap');
      else if (h.slack > 2.6) loseFish(G, events, 'escape');
      else if (h.distance <= 0) landFish(G, events);
      break;
    }
    case 'toast': {
      if (G.toastT <= 0) { G.phase = 'idle'; if (G.clock >= DAY_END) endDay(G, events); }
      break;
    }
    default: break;
  }
  return events;
}

export function endDay(G, events) {
  if (G.screen === 'dayend') return;
  G.screen = 'dayend'; G.phase = 'idle'; G.bobber = null; G.hooked = null;
  saveBest(G);
  events.push('bell');
}

export function splashAt(G, x, y, n) {
  for (let i = 0; i < n; i++) {
    G.splash.push({ x: x + G.rng.range(-8, 8), y, vx: G.rng.range(-95, 95), vy: G.rng.range(-260, -70), life: G.rng.range(0.35, 0.8), r: G.rng.range(1.6, 3.6) });
  }
  rippleAt(G, x);
}
export function rippleAt(G, x) {
  G.ripples.push({ x, y: WORLD.waterY + 10 + G.rng.range(0, 26), r: 6, a: 0.75 });
  if (G.ripples.length > 40) G.ripples.shift();
}
