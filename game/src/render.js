// Canvas painter: sky by the clock, harbour, pier, fisher, line and fish.
// Everything is drawn in code — no images, no fonts, no network.
import { WORLD, tensionCap, ZONE_NAMES } from './fishing.js';
import { RARITY } from './fish-data.js';
import { dayPart } from './state.js';

const { W, H, waterY } = WORLD;

function lerp(a, b, t) { return a + (b - a) * t; }
function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function mix(c1, c2, t) {
  const a = hexRgb(c1), b = hexRgb(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
// [clockHour, skyTop, skyLow, waterTop, waterDeep, sunColour]
const SKY = [
  [6, '#3d4a7a', '#f2a56b', '#4a6b8a', '#22354d', '#ffb36b'],
  [8.5, '#5f9fd8', '#cfe8f2', '#3f83a8', '#1f4a63', '#fff3c4'],
  [13, '#4a94d8', '#d8f0f8', '#3790b5', '#1c4e6b', '#fff8d8'],
  [16.5, '#5a7fc0', '#f6c98a', '#40708f', '#203d55', '#ffd98a'],
  [19, '#2e2a55', '#e87a4d', '#3a4a72', '#182238', '#ff9a5c'],
];
function palette(clock) {
  const h = clock / 60;
  let i = 0;
  while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  return { top: mix(a[1], b[1], t), low: mix(a[2], b[2], t), wTop: mix(a[3], b[3], t), wDeep: mix(a[4], b[4], t), sun: mix(a[5], b[5], t), h };
}

export function drawFish(ctx, sp, x, y, size, flip = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip, 1); ctx.globalAlpha = alpha;
  const L = size, D = size * (sp.pattern === 'round' ? 0.78 : sp.pattern === 'eel' ? 0.3 : 0.46);
  // Tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.72, -D * 0.62); ctx.lineTo(-L * 0.62, 0); ctx.lineTo(-L * 0.72, D * 0.62);
  ctx.closePath(); ctx.fill();
  // Dorsal fin (a sail for the marlin)
  ctx.beginPath();
  if (sp.pattern === 'sail') {
    ctx.moveTo(-L * 0.3, -D * 0.4); ctx.quadraticCurveTo(0, -D * 1.7, L * 0.34, -D * 0.42);
  } else {
    ctx.moveTo(-L * 0.22, -D * 0.42); ctx.quadraticCurveTo(L * 0.05, -D * 0.95, L * 0.28, -D * 0.4);
  }
  ctx.closePath(); ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -D / 2, 0, D / 2);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.62, sp.body); grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.48, 0);
  ctx.quadraticCurveTo(-L * 0.1, -D * 0.58, L * 0.34, -D * 0.34);
  ctx.quadraticCurveTo(L * 0.56, -D * 0.08, L * 0.56, 0);
  ctx.quadraticCurveTo(L * 0.56, D * 0.12, L * 0.34, D * 0.36);
  ctx.quadraticCurveTo(-L * 0.1, D * 0.58, -L * 0.48, 0);
  ctx.fill();
  // Patterns, clipped to the body
  ctx.save(); ctx.clip();
  ctx.fillStyle = sp.fin; ctx.globalAlpha = alpha * 0.55;
  if (sp.pattern === 'stripes') for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.34 + i * L * 0.17, -D / 2, L * 0.07, D);
  if (sp.pattern === 'spots') for (let i = 0; i < 14; i++) {
    const px = -L * 0.4 + ((i * 37) % 80) / 100 * L, py = -D * 0.34 + ((i * 23) % 60) / 100 * D;
    ctx.beginPath(); ctx.arc(px, py, size * 0.035, 0, 7); ctx.fill();
  }
  if (sp.pattern === 'patches') for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(-L * 0.3 + i * L * 0.22, (i % 2 ? -1 : 1) * D * 0.14, L * 0.13, D * 0.3, 0.4, 0, 7); ctx.fill();
  }
  if (sp.pattern === 'plates') for (let i = 0; i < 6; i++) ctx.fillRect(-L * 0.38 + i * L * 0.15, -D * 0.5, L * 0.035, D);
  ctx.restore();
  // Pectoral fin + gill
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); ctx.moveTo(L * 0.08, D * 0.1); ctx.lineTo(-L * 0.12, D * 0.52); ctx.lineTo(L * 0.2, D * 0.34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1, size * 0.02);
  ctx.beginPath(); ctx.arc(L * 0.3, 0, D * 0.42, -1.1, 1.1); ctx.stroke();
  // Marlin bill / catfish whiskers
  if (sp.pattern === 'sail') {
    ctx.strokeStyle = sp.fin; ctx.lineWidth = Math.max(2, size * 0.035);
    ctx.beginPath(); ctx.moveTo(L * 0.54, -D * 0.05); ctx.lineTo(L * 0.95, -D * 0.12); ctx.stroke();
  }
  if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = sp.belly; ctx.lineWidth = Math.max(1.4, size * 0.022);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.5, s * D * 0.12);
      ctx.quadraticCurveTo(L * 0.78, s * D * 0.3, L * 0.92, s * D * 0.55); ctx.stroke();
    }
  }
  // Eye + mouth
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * 0.4, -D * 0.14, size * 0.042, 0, 7); ctx.fill();
  ctx.fillStyle = '#18222b'; ctx.beginPath(); ctx.arc(L * 0.415, -D * 0.14, size * 0.023, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, size * 0.02);
  ctx.beginPath(); ctx.arc(L * 0.52, D * 0.08, size * 0.05, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, G, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, waterY);
  g.addColorStop(0, pal.top); g.addColorStop(1, pal.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, waterY);
  // Sun arcs across the day; moon rises at dusk.
  const t = (pal.h - 6) / 13;
  const sx = 180 + t * 920, sy = 330 - Math.sin(Math.min(1, t) * Math.PI) * 235;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.3, 'rgba(255,214,150,0.35)'); glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow; ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  if (pal.h > 17.4) {
    ctx.fillStyle = '#f2f0dc'; ctx.beginPath(); ctx.arc(1130, 92, 24, 0, 7); ctx.fill();
    ctx.fillStyle = pal.top; ctx.beginPath(); ctx.arc(1142, 84, 21, 0, 7); ctx.fill();
  }
  // Clouds drift; rain clouds darken.
  const dark = G.weather.id === 'rain' || G.weather.id === 'overcast';
  ctx.fillStyle = dark ? 'rgba(70,82,98,0.75)' : 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + G.time * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 52 + (i % 3) * 46;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.62, 0, 0, 7); ctx.fill();
    }
  }
  // Distant hills + lighthouse
  ctx.fillStyle = 'rgba(38,58,78,0.55)';
  ctx.beginPath(); ctx.moveTo(0, waterY);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, waterY - 46 - Math.sin(x * 0.006 + 2) * 34 - Math.sin(x * 0.017) * 12);
  ctx.lineTo(W, waterY); ctx.closePath(); ctx.fill();
  const lx = 1186, ly = waterY - 118;
  ctx.fillStyle = '#e8e2d4'; ctx.fillRect(lx, ly, 26, 118);
  ctx.fillStyle = '#c8503d'; ctx.fillRect(lx, ly + 26, 26, 20); ctx.fillRect(lx, ly + 68, 26, 20);
  ctx.fillStyle = '#33404e'; ctx.fillRect(lx - 3, ly - 14, 32, 14);
  if (dayPart(G) !== 'day') {
    const beam = ctx.createLinearGradient(lx, ly, lx - 330, ly + 60);
    beam.addColorStop(0, 'rgba(255,230,160,0.5)'); beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(lx + 8, ly - 8); ctx.lineTo(lx - 330, ly + 26); ctx.lineTo(lx - 330, ly + 96); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(lx + 13, ly - 7, 7, 0, 7); ctx.fill();
  }
  // Birds
  ctx.strokeStyle = 'rgba(30,42,56,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 317 + G.time * 22) % (W + 120)) - 60;
    const by = 92 + i * 26 + Math.sin(G.time * 2 + i) * 6;
    const flap = Math.sin(G.time * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx, by);
    ctx.quadraticCurveTo(bx, by - 5, bx + 11, by + flap); ctx.stroke();
  }
}

function drawWater(ctx, G, pal) {
  const g = ctx.createLinearGradient(0, waterY, 0, H);
  g.addColorStop(0, pal.wTop); g.addColorStop(1, pal.wDeep);
  ctx.fillStyle = g; ctx.fillRect(0, waterY, W, H - waterY);
  if (G.spot === 'deep') { ctx.fillStyle = 'rgba(6,18,36,0.35)'; ctx.fillRect(0, waterY, W, H - waterY); }
  // Sun glitter path
  const t = (pal.h - 6) / 13, sx = 180 + t * 920;
  ctx.fillStyle = 'rgba(255,240,200,0.20)';
  for (let i = 0; i < 46; i++) {
    const y = waterY + 8 + i * 6;
    const spread = 26 + i * 3.4;
    const x = sx + Math.sin(i * 12.9898 + Math.floor(G.time * 3)) * spread;
    ctx.fillRect(x, y, 16 + (i % 5) * 7, 2.4);
  }
  // Wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = waterY + 16 + row * 38;
    ctx.beginPath();
    for (let x = 380; x < W; x += 14) {
      const yy = y + Math.sin(x * 0.03 + G.time * (1.6 + row * 0.22) + row * 2) * 3;
      x === 380 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Zone markers: buoys at Near / Mid / Far
  const labels = ['NEAR', 'MID', 'FAR'];
  [560, 800, 1075].forEach((x, i) => {
    const bob = Math.sin(G.time * 2 + i * 2.1) * 3;
    ctx.fillStyle = i === G.castZone && G.phase !== 'idle' ? '#ffc857' : '#d8543d';
    ctx.beginPath(); ctx.moveTo(x - 11, waterY + 14 + bob); ctx.lineTo(x + 11, waterY + 14 + bob); ctx.lineTo(x, waterY - 8 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(labels[i], x, waterY + 34 + bob);
  });
  // Fish shadows under the surface
  for (const s of G.shadows) {
    const wiggle = Math.sin(s.phase) * 0.14;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(wiggle); ctx.scale(s.v > 0 ? 1 : -1, 1);
    ctx.fillStyle = s.curious ? 'rgba(10,30,48,0.55)' : 'rgba(10,30,48,0.38)';
    ctx.beginPath(); ctx.ellipse(0, 0, s.size, s.size * 0.32, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s.size, 0); ctx.lineTo(-s.size * 1.45, -s.size * 0.34); ctx.lineTo(-s.size * 1.45, s.size * 0.34); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Ripples + splash droplets
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,246,255,0.9)';
  for (const p of G.splash) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  if (G.spot === 'reed') drawReeds(ctx, G, 1);
}

function drawReeds(ctx, G, layer) {
  ctx.strokeStyle = layer ? 'rgba(46,84,52,0.9)' : 'rgba(46,84,52,0.6)';
  for (let i = 0; i < 26; i++) {
    const x = 1150 + (i * 53) % 150 + Math.sin(i * 7) * 8;
    const hgt = 120 + ((i * 37) % 90);
    const sway = Math.sin(G.time * 1.4 + i) * 7;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt); ctx.stroke();
    if (i % 3 === 0) { ctx.fillStyle = '#7a5a38'; ctx.fillRect(x + sway - 4, H - hgt - 26, 8, 30); }
  }
}

function drawPierAndFisher(ctx, G) {
  const deckY = WORLD.deckY;
  // Posts + deck planks
  ctx.fillStyle = '#4c3a28';
  for (const x of [36, 150, 264, 338]) ctx.fillRect(x, deckY, 16, H - deckY);
  ctx.fillStyle = '#7a5c3e'; ctx.fillRect(0, deckY - 14, 368, 16);
  ctx.fillStyle = '#8d6c48';
  for (let x = 4; x < 360; x += 46) ctx.fillRect(x, deckY - 14, 40, 5);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
  for (let x = 44; x < 368; x += 46) { ctx.beginPath(); ctx.moveTo(x, deckY - 14); ctx.lineTo(x, deckY + 2); ctx.stroke(); }
  // Bucket + crate + coiled rope
  ctx.fillStyle = '#5b7d8c'; ctx.beginPath();
  ctx.moveTo(196, deckY - 14); ctx.lineTo(204, deckY - 48); ctx.lineTo(238, deckY - 48); ctx.lineTo(246, deckY - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fd4e8'; ctx.beginPath(); ctx.ellipse(221, deckY - 48, 17, 4.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#a07a4e'; ctx.fillRect(96, deckY - 52, 52, 38);
  ctx.strokeStyle = '#7a5c3e'; ctx.strokeRect(96, deckY - 52, 52, 38);
  ctx.beginPath(); ctx.moveTo(96, deckY - 52); ctx.lineTo(148, deckY - 14); ctx.moveTo(148, deckY - 52); ctx.lineTo(96, deckY - 14); ctx.stroke();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(70, deckY - 16, 22, 6, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(70, deckY - 20, 15, 4.5, 0, 0, 7); ctx.stroke();
  // Lantern posts (lit at dawn/dusk, brighter with the lantern upgrade)
  const lit = dayPart(G) !== 'day' || G.gear.lantern > 0;
  for (const x of [52, 352]) {
    ctx.fillStyle = '#3d2f20'; ctx.fillRect(x - 3, deckY - 118, 6, 104);
    if (lit) {
      const r = 46 + G.gear.lantern * 22;
      const glow = ctx.createRadialGradient(x, deckY - 126, 4, x, deckY - 126, r);
      glow.addColorStop(0, 'rgba(255,205,110,0.85)'); glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow; ctx.fillRect(x - r, deckY - 126 - r, r * 2, r * 2);
    }
    ctx.fillStyle = lit ? '#ffd98a' : '#8a97a3';
    ctx.fillRect(x - 8, deckY - 136, 16, 20);
    ctx.fillStyle = '#3d2f20'; ctx.fillRect(x - 10, deckY - 140, 20, 5);
  }
  // The fisher: oilskin coat, hat, rod that bends with tension
  const fx = 298, fy = deckY - 14;
  const lean = G.phase === 'reeling' ? -0.1 : G.phase === 'charging' ? 0.06 : 0;
  ctx.save(); ctx.translate(fx, fy); ctx.rotate(lean);
  ctx.fillStyle = '#2e3d4d'; // legs / boots
  ctx.fillRect(-11, -52, 9, 52); ctx.fillRect(3, -52, 9, 52);
  ctx.fillStyle = '#1d2733'; ctx.fillRect(-14, -6, 14, 6); ctx.fillRect(1, -6, 14, 6);
  const coat = ctx.createLinearGradient(0, -118, 0, -46);
  coat.addColorStop(0, '#e0a83d'); coat.addColorStop(1, '#b97e26');
  ctx.fillStyle = coat; // coat
  ctx.beginPath();
  ctx.moveTo(-17, -46); ctx.quadraticCurveTo(-19, -104, -8, -116);
  ctx.lineTo(13, -116); ctx.quadraticCurveTo(21, -92, 18, -46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5f1c'; ctx.fillRect(-17, -58, 35, 6); // belt
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(3, -128, 12.5, 0, 7); ctx.fill(); // head
  ctx.fillStyle = '#5d4a2f'; // beard
  ctx.beginPath(); ctx.arc(8, -120, 8, 0.2, 2.6); ctx.fill();
  ctx.fillStyle = '#c8503d'; // sou'wester hat
  ctx.beginPath(); ctx.ellipse(2, -138, 21, 6, -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -139, 12, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#b97e26'; ctx.lineWidth = 10; ctx.lineCap = 'round'; // arms to the rod grip
  ctx.beginPath(); ctx.moveTo(8, -104); ctx.lineTo(34, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -96); ctx.lineTo(26, -78); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(35, -88, 5.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(27, -77, 5.5, 0, 7); ctx.fill();
  ctx.restore();
  // Rod: grip → tip, bending toward the fish under tension
  const grip = { x: fx + 34, y: fy - 88 };
  let bend = 0;
  if (G.phase === 'charging') bend = -G.power * 0.5;
  if (G.phase === 'reeling' && G.hooked) bend = (G.hooked.tension / tensionCap(G)) * 74;
  if (G.phase === 'bite') bend = 34;
  const tip = { x: grip.x + 128 - bend * 0.55, y: grip.y - 118 + bend };
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 18);
  ctx.quadraticCurveTo(grip.x + 72, grip.y - 86 + bend * 0.35, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 16);
  ctx.quadraticCurveTo(grip.x + 72, grip.y - 88 + bend * 0.35, tip.x, tip.y - 2); ctx.stroke();
  // Reel spool
  ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 8, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b7683'; ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 8, 4, 0, 7); ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, G, tip) {
  let target = null;
  if (G.phase === 'reeling' && G.hooked) target = { x: G.hooked.x + 26, y: fishY(G) - 6 };
  else if (G.bobber) target = { x: G.bobber.x, y: G.bobber.y - (G.bobber.dip || 0) * 9 };
  if (!target) return;
  const taut = G.phase === 'reeling' ? Math.min(1, G.hooked.tension / tensionCap(G)) : 0.25;
  const sag = (1 - taut) * 46;
  ctx.strokeStyle = taut > 0.82 ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = taut > 0.6 ? 2.4 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
  if (G.bobber && G.phase !== 'reeling') {
    const b = G.bobber, y = b.y - (b.dip || 0) * 9 + Math.sin(G.time * 3.2) * 2;
    ctx.fillStyle = '#e8e2d4'; ctx.beginPath(); ctx.arc(b.x, y, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#d84a35'; ctx.beginPath(); ctx.arc(b.x, y, 8, Math.PI, 0); ctx.fill();
    ctx.fillRect(b.x - 1.6, y - 17, 3.2, 10);
    ctx.fillStyle = '#ffc857'; ctx.beginPath(); ctx.arc(b.x, y - 18, 3.4, 0, 7); ctx.fill();
  }
  if (G.phase === 'bite') {
    const pulse = 1 + Math.sin(G.time * 16) * 0.16;
    ctx.save(); ctx.translate(G.bobber.x, waterY - 64); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffc857'; ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 3;
    ctx.font = '900 54px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeText('!', 0, 0); ctx.fillText('!', 0, 0);
    ctx.font = '900 25px system-ui, sans-serif';
    ctx.strokeText('BITE!', 0, -44); ctx.fillText('BITE!', 0, -44);
    ctx.restore();
  }
}

export function fishY(G) {
  const h = G.hooked;
  if (!h) return waterY + 40;
  const leapArc = h.leap > 0 ? Math.sin((1 - h.leap) * Math.PI) * 118 : 0;
  return h.y - leapArc;
}

function drawHookedFish(ctx, G) {
  const h = G.hooked;
  if (!h) return;
  const y = fishY(G);
  const thrash = Math.sin(G.time * 13) * (h.surge > 0 ? 0.34 : 0.16);
  const size = 74 + Math.min(120, h.kg * 13);
  ctx.save(); ctx.translate(h.x, y); ctx.rotate(thrash - (h.leap > 0 ? 0.5 : 0)); ctx.translate(-h.x, -y);
  drawFish(ctx, h.species, h.x, y, size, -1);
  ctx.restore();
  // Nameplate so the fight reads at a glance
  const label = `${h.species.name} · ${h.kg.toFixed(2)} kg`;
  ctx.font = '700 17px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 26;
  const lx = Math.min(W - w - 14, Math.max(392, h.x - w / 2)), ly = Math.max(96, y - size * 0.62 - 52);
  ctx.fillStyle = 'rgba(10,22,34,0.78)';
  ctx.beginPath(); ctx.roundRect(lx, ly, w, 32, 9); ctx.fill();
  ctx.fillStyle = RARITY[h.species.rarity].color; ctx.textAlign = 'center';
  ctx.fillText(label, lx + w / 2, ly + 21);
}

function drawMeters(ctx, G) {
  if (G.phase === 'charging') {
    const x = 430, y = 596, w = 560, h = 30;
    ctx.fillStyle = 'rgba(10,22,34,0.78)'; ctx.beginPath(); ctx.roundRect(x - 14, y - 44, w + 28, h + 66, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('CAST POWER', x, y - 16);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffc857';
    ctx.fillText(`${ZONE_NAMES[G.power < 36 ? 0 : G.power < 72 ? 1 : 2]} water`, x + w, y - 16);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5fb6e8'); grad.addColorStop(0.55, '#7fd08a'); grad.addColorStop(0.85, '#ffc857'); grad.addColorStop(1, '#e85d4d');
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * G.power / 100), h, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (const zx of [0.36, 0.72]) { ctx.beginPath(); ctx.moveTo(x + w * zx, y - 4); ctx.lineTo(x + w * zx, y + h + 4); ctx.stroke(); }
  }
  if (G.phase === 'reeling' && G.hooked) {
    const h = G.hooked, cap = tensionCap(G), frac = Math.min(1, h.tension / cap);
    const x = 430, y = 588, w = 560;
    ctx.fillStyle = 'rgba(10,22,34,0.8)'; ctx.beginPath(); ctx.roundRect(x - 16, y - 52, w + 32, 118, 14); ctx.fill();
    ctx.font = '800 18px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
    ctx.fillText('LINE TENSION', x, y - 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = frac > 0.82 ? '#ff7a6b' : frac > 0.6 ? '#ffc857' : '#7fd08a';
    ctx.fillText(frac > 0.82 ? 'ABOUT TO SNAP!' : frac < 0.08 ? 'TOO SLACK…' : `${Math.round(frac * 100)}%`, x + w, y - 22);
    // Tension bar with sweet zone
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.roundRect(x, y - 12, w, 24, 8); ctx.fill();
    ctx.fillStyle = 'rgba(127,208,138,0.4)'; ctx.fillRect(x + w * 0.32, y - 12, w * 0.54, 24);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5fb6e8'); grad.addColorStop(0.6, '#7fd08a'); grad.addColorStop(0.85, '#ffc857'); grad.addColorStop(1, '#e83d2d');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(x, y - 12, Math.max(10, w * frac), 24, 8); ctx.fill();
    // Distance + stamina
    ctx.font = '700 16px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#cfe3ee';
    ctx.fillText(`Distance ${Math.max(0, h.distance).toFixed(1)} m`, x, y + 38);
    ctx.textAlign = 'right'; ctx.fillText(h.surge > 0 ? 'IT SURGES — EASE OFF!' : h.surgeWarn > 0 ? 'It gathers itself…' : 'Hold to reel', x + w, y + 38);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.roundRect(x, y + 46, w, 10, 5); ctx.fill();
    ctx.fillStyle = '#ffc857';
    ctx.beginPath(); ctx.roundRect(x, y + 46, Math.max(6, w * (1 - h.distance / h.startDistance)), 10, 5); ctx.fill();
    if (h.surgeWarn > 0 || h.surge > 0) {
      ctx.fillStyle = h.surge > 0 ? '#ff7a6b' : '#ffc857';
      ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(h.surge > 0 ? '⚠ SURGE!' : '…', h.x, Math.max(150, fishY(G) - 120));
    }
  }
}

function drawWeatherFx(ctx, G) {
  if (G.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const x = (i * 173 + G.time * 260) % W;
      const y = (i * 211 + G.time * 620) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }
  if (G.weather.id === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const y = 90 + i * 42 + Math.sin(G.time * 2 + i) * 8;
      const x = ((i * 331 + G.time * 420) % (W + 320)) - 160;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 70, y - 12, x + 150, y); ctx.stroke();
    }
  }
}

export function drawScene(ctx, G) {
  const pal = palette(G.clock);
  drawSky(ctx, G, pal);
  drawWater(ctx, G, pal);
  const tip = drawPierAndFisher(ctx, G);
  drawHookedFish(ctx, G);
  drawLineAndBobber(ctx, G, tip);
  drawWeatherFx(ctx, G);
  drawMeters(ctx, G);
  if (G.toastT > 0 && G.toast && G.screen === 'play') {
    ctx.font = '800 24px system-ui, sans-serif';
    const w = ctx.measureText(G.toast).width + 44;
    ctx.fillStyle = 'rgba(10,22,34,0.85)';
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 148, w, 46, 13); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center';
    ctx.fillText(G.toast, W / 2, 179);
  }
}
