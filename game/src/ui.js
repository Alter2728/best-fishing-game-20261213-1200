// DOM interface: HUD chips, spot/bait tabs, and the title / help / shop /
// log / catch / day-end panels. The canvas paints the harbour behind them.
import { BAITS, GEAR, RARITY, SPECIES, SPOTS } from './fish-data.js';
import { clockLabel, dayPart, speciesOf, totalKg } from './state.js';
import { drawFish } from './render.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function hudHtml(G) {
  const part = { dawn: 'Dawn', day: 'Daytime', dusk: 'Dusk' }[dayPart(G)];
  const spots = SPOTS.map((s, i) =>
    `<button class="tab ${G.spot === s.id ? 'on' : ''}" data-action="spot" data-id="${s.id}">${i + 1} · ${s.name.replace('Lantern ','').replace(' Channel','')}<small>${s.depth}</small></button>`).join('');
  const baits = BAITS.map((b) =>
    `<button class="tab ${G.bait === b.id ? 'on' : ''}" data-action="bait" data-id="${b.id}">${b.name} ×${G.baitStock[b.id]}</button>`).join('');
  return `
    <div class="chip"><div class="lab">Coins</div><div class="val gold">◉ ${G.coins}</div><div class="sub">earned today ${G.earnedToday}</div></div>
    <div class="chip"><div class="lab">Catch counted</div><div class="val">🎣 ${G.catches.length} fish</div><div class="sub">${totalKg(G).toFixed(1)} kg · ${Object.keys(G.log).length}/${SPECIES.length} species</div></div>
    <div class="chip"><div class="lab">${part} · ${G.weather.icon} ${G.weather.name}</div><div class="val">${clockLabel(G)}</div><div class="sub">harbour closes 19:00</div></div>
    <div class="spacer"></div>
    <div class="tabs">${spots}</div>
    <div class="tabs">${baits}</div>
    <div class="tabs">
      <button class="btn" data-action="shop">🛒 Shop</button>
      <button class="btn" data-action="log">📖 Log</button>
      <button class="btn" data-action="help">? Help</button>
      <button class="btn" data-action="mute">${G.muted ? '🔇' : '🔊'}</button>
    </div>`;
}

export function hintHtml(G) {
  if (G.screen === 'title') return 'Press <b>Enter</b> to start your day on the pier';
  if (G.screen === 'dayend') return 'The harbour bell has rung — press <b>Enter</b> for a new day';
  if (G.overlay) return 'Press <b>Esc</b> to return to the water';
  const hints = {
    idle: '<b>Hold SPACE / mouse</b> to charge a cast · <b>1–3</b> spot · <b>Q</b> bait · <b>B</b> shop · <b>L</b> log',
    charging: 'Release to cast — land in <b>Far</b> water for the big ones',
    casting: '…',
    waiting: 'Watch the bobber. Little dips are nibbles — wait for the <b>BITE!</b>',
    bite: '<b>NOW!</b> Press SPACE / click to set the hook!',
    reeling: '<b>Hold</b> to reel · <b>release</b> on the surge · keep tension in the green',
    caught: 'Press <b>SPACE</b> to cast again · <b>L</b> to admire the log',
    toast: G.message,
  };
  return hints[G.phase] || G.message;
}

function questsHtml(G) {
  return `<div class="quests">${G.quests.map((q) => {
    const now = Math.min(q.goal, q.metric(G));
    return `<div class="quest ${q.done ? 'done' : ''}"><span>${q.done ? '✓' : '◎'} ${esc(q.text)}</span><span>${now}/${q.goal} · +${q.reward} ◉</span></div>`;
  }).join('')}</div>`;
}

function titleHtml(G) {
  return `<div class="card">
    <div class="lab muted" style="letter-spacing:.24em;font-weight:800">A FISHING DAY IN</div>
    <h1>DUSKLINE <span class="accent">HARBOR</span></h1>
    <p class="tag">One pier, three spots, fourteen species — and the Gilded Carp rises at dawn.</p>
    <p>Charge your cast into near, mid or far water. Read the nibbles, strike on the
    <b>BITE!</b>, then work the reel: hold to wind in, ease off when the fish surges,
    or the line snaps. Sell every catch, upgrade rod, line, reel and lantern at the
    shop, fill the log, and finish the day's quests before the 19:00 bell.</p>
    <div class="cols">
      <div><kbd>Hold Space</kbd> charge &amp; cast · strike · reel</div>
      <div><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Lantern Pier / Reed Bend / Deep Channel</div>
      <div><kbd>Q</kbd> change bait — worm, lure, glow shrimp</div>
      <div><kbd>B</kbd> shop · <kbd>L</kbd> catch log · <kbd>H</kbd> help · <kbd>P</kbd> pause · <kbd>M</kbd> mute</div>
    </div>
    ${G.best ? `<p class="muted">Best day so far: ${G.best.coins} coins · ${G.best.catches} fish · ${G.best.kg} kg · ${G.best.species} species</p>` : ''}
    <div class="row"><button class="btn big" data-action="start">🎣 Start fishing</button>
    <span class="muted">Mouse &amp; touch work too. Dawn and dusk feed best; rain stirs the rare ones.</span></div>
  </div>`;
}

function helpHtml() {
  return `<div class="card"><h2>How to <span class="accent">fish</span></h2>
    <div class="cols">
      <div><b>1 · Cast.</b> Hold <kbd>Space</kbd> (or mouse) to charge, release to cast. Near water is safe and small; far water holds sturgeon and marlin. Your spot (keys <kbd>1–3</kbd>) decides who lives there.</div>
      <div><b>2 · Bait.</b> <kbd>Q</kbd> swaps bait. Worms are cheap, shiny lures draw predators fast, glow shrimp wakes rare fish at dusk. Every cast spends one.</div>
      <div><b>3 · Strike.</b> Small dips are nibbles — don't flinch. On the <b>BITE!</b> press fast: a strike inside a blink is a <b>Perfect Hook</b> and reels quicker.</div>
      <div><b>4 · Reel.</b> Hold to wind in; tension climbs. Keep it in the green to tire the fish. When it <b>surges</b>, release or the line snaps. Too slack for long and it shakes free.</div>
      <div><b>5 · Spend.</b> Catches sell on the spot. The shop (<kbd>B</kbd>) sells bait and four upgrade lines: rod, line, reel, lantern.</div>
      <div><b>6 · The day.</b> 06:00–19:00. Species feed at dawn, day or dusk; weather turns hourly. Quests and the species log (<kbd>L</kbd>) show what the day was worth.</div>
    </div>
    <div class="row"><button class="btn big" data-action="close">Back to the water</button></div></div>`;
}

function shopHtml(G) {
  const gear = GEAR.map((g) => {
    const lvl = G.gear[g.id], maxed = lvl >= 3;
    const price = maxed ? null : g.prices[lvl];
    return `<div class="item"><div><h3>${g.name} — ${g.levels[lvl]}</h3>
      <div class="pips">${'●'.repeat(lvl + 1)}${'○'.repeat(3 - lvl)}</div>
      <p>${g.note}${maxed ? '' : `<br>Next: <b>${g.levels[lvl + 1]}</b>`}</p></div>
      <button class="btn buy" data-action="buy-gear" data-id="${g.id}" ${maxed || G.coins < price ? 'disabled' : ''}>${maxed ? 'MAX' : `Buy ◉ ${price}`}</button></div>`;
  }).join('');
  const bait = BAITS.map((b) => `<div class="item"><div><h3>${b.name} ×${G.baitStock[b.id]} in the tin</h3>
    <p>${b.note}</p></div>
    <button class="btn buy" data-action="buy-bait" data-id="${b.id}" ${G.coins < b.price * 5 ? 'disabled' : ''}>5 for ◉ ${b.price * 5}</button></div>`).join('');
  return `<div class="card"><h2>Harbour <span class="accent">Shop</span> <span class="gold" style="float:right">◉ ${G.coins}</span></h2>
    <p class="muted">Gear changes the cast, the snap point and the fight. The clock waits while you shop.</p>
    <div class="shopgrid">${gear}${bait}</div>
    <div class="row"><button class="btn big" data-action="close">Back to fishing</button>
    <span class="muted">Tip: a better line forgives a late release on a marlin surge.</span></div></div>`;
}

function logHtml(G) {
  const cells = SPECIES.map((s) => {
    const e = G.log[s.id];
    return `<div class="species ${e ? '' : 'unknown'}">
      <canvas width="220" height="70" data-fish="${s.id}"></canvas>
      <h4 style="color:${RARITY[s.rarity].color}">${e ? s.name : '???'}</h4>
      <p>${RARITY[s.rarity].name} · ${s.depth} m · ${s.time}</p>
      <p>${e ? `×${e.count} · best ${e.bestKg.toFixed(2)} kg` : 'not yet caught'}</p></div>`;
  }).join('');
  return `<div class="card"><h2>Catch <span class="accent">Log</span>
    <span class="gold" style="float:right">${G.catches.length} fish · ${totalKg(G).toFixed(1)} kg · ◉ ${G.earnedToday} today</span></h2>
    <p class="muted">${Object.keys(G.log).length} of ${SPECIES.length} species logged. Silhouettes wait for their first catch.</p>
    <div class="loggrid">${cells}</div>
    <h2 style="font-size:21px;margin-top:16px">Today's quests</h2>${questsHtml(G)}
    <div class="row"><button class="btn big" data-action="close">Back to fishing</button></div></div>`;
}

function catchHtml(G) {
  const c = G.lastCatch, s = c.species, r = RARITY[s.rarity];
  return `<div class="card catchcard">
    ${G.newSpecies ? '<div class="newbadge">★ NEW SPECIES LOGGED ★</div>' : ''}
    <div class="rarity" style="color:${r.color}">${r.name}${c.perfect ? ' · Perfect Hook' : ''}</div>
    <h2>${s.name}</h2>
    <canvas id="catch-fish" width="460" height="210"></canvas>
    <p>${esc(s.blurb)}</p>
    <div class="catchstats">
      <div><div class="lab">Weight</div><div class="val">${c.kg.toFixed(2)} kg</div></div>
      <div><div class="lab">Sold for</div><div class="val gold">◉ ${c.coins}</div></div>
      <div><div class="lab">Catch #</div><div class="val">${G.catches.length}</div></div>
      <div><div class="lab">Day total</div><div class="val">${totalKg(G).toFixed(1)} kg</div></div>
    </div>
    <div class="row" style="justify-content:center"><button class="btn big" data-action="continue">Cast again</button>
    <button class="btn" data-action="log">📖 Log</button><button class="btn" data-action="shop">🛒 Shop</button></div>
  </div>`;
}

function dayEndHtml(G) {
  const rows = [...G.catches].sort((a, b) => b.coins - a.coins).slice(0, 7).map((c) => {
    const s = speciesOf(c);
    return `<tr><td style="color:${RARITY[s.rarity].color}">${s.name}</td><td>${RARITY[s.rarity].name}</td><td>${c.kg.toFixed(2)} kg</td><td>◉ ${c.coins}</td></tr>`;
  }).join('');
  const questRows = G.quests.map((q) =>
    `<tr><td>${q.done ? '✓' : '◎'} ${esc(q.text)}</td><td>${q.done ? 'done' : `${Math.min(q.goal, q.metric(G))}/${q.goal}`}</td><td></td><td>${q.done ? `◉ ${q.reward}` : '—'}</td></tr>`).join('');
  return `<div class="card"><h2>The harbour bell — <span class="accent">day's worth</span></h2>
    <p>${G.catches.length} fish counted · ${totalKg(G).toFixed(1)} kg landed · ${Object.keys(G.log).length} species in the log.
    ${G.best ? `Best day on record: ◉ ${G.best.coins}.` : ''}</p>
    <table class="ledger"><tr><th>Finest catches</th><th>Rarity</th><th>Weight</th><th>Value</th></tr>
    ${rows || '<tr><td colspan="4">The fish kept their secrets today.</td></tr>'}${questRows}
    <tr class="total"><td>Earned today</td><td></td><td>${totalKg(G).toFixed(1)} kg</td><td>◉ ${G.earnedToday}</td></tr></table>
    <div class="row"><button class="btn big" data-action="newday">🌅 Fish a new day</button>
    <span class="muted">Coins, gear and the log carry over. The Gilded Carp is still out there.</span></div></div>`;
}

export function panelHtml(G) {
  if (G.screen === 'title') return `<div class="scrim"></div>${titleHtml(G)}`;
  if (G.screen === 'dayend') return `<div class="scrim"></div>${dayEndHtml(G)}`;
  if (G.overlay === 'help') return `<div class="scrim"></div>${helpHtml()}`;
  if (G.overlay === 'pause') return `<div class="scrim"></div><div class="card" style="width:min(460px,92%);text-align:center">
    <h2>Paused</h2><p>The tide waits for no one — except now.</p>
    <div class="row" style="justify-content:center"><button class="btn big" data-action="close">Resume</button></div></div>`;
  if (G.overlay === 'shop') return `<div class="scrim"></div>${shopHtml(G)}`;
  if (G.overlay === 'log') return `<div class="scrim"></div>${logHtml(G)}`;
  if (G.phase === 'caught' && G.lastCatch) return `<div class="scrim" style="background:rgba(7,15,26,0.18)"></div>${catchHtml(G)}`;
  return '';
}

// After panel HTML lands, paint the little fish portraits.
export function paintPanelFish(root, G) {
  root.querySelectorAll('canvas[data-fish]').forEach((cv) => {
    const s = SPECIES.find((x) => x.id === cv.dataset.fish);
    const ctx = cv.getContext('2d');
    if (G.log[s.id]) drawFish(ctx, s, 110, 36, 150, 1);
    else drawFish(ctx, { ...s, body: '#22384e', belly: '#22384e', fin: '#1a2c3e' }, 110, 36, 150, 1, 0.9);
  });
  const big = root.querySelector('#catch-fish');
  if (big && G.lastCatch) drawFish(big.getContext('2d'), G.lastCatch.species, 230, 108, 330, 1);
}

export function buyGear(G, id) {
  const g = GEAR.find((x) => x.id === id), lvl = G.gear[id];
  if (lvl >= 3 || G.coins < g.prices[lvl]) return false;
  G.coins -= g.prices[lvl]; G.gear[id]++;
  return true;
}
export function buyBait(G, id) {
  const b = BAITS.find((x) => x.id === id);
  if (G.coins < b.price * 5) return false;
  G.coins -= b.price * 5; G.baitStock[id] += 5;
  return true;
}
