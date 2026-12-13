// Synthesized WebAudio SFX — splashes, reel clicks, a harbour bell. No files.
let ctx = null, muted = false;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.15, freq = 900, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = c.createGain(); g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  cast() { noise(0.35, 0.06, 1600); tone(500, 0.3, 'sine', 0.03, 900); },
  splash(big = false) { noise(big ? 0.5 : 0.28, big ? 0.22 : 0.13, 700); tone(220, 0.2, 'sine', 0.05, 90); },
  bite() { tone(880, 0.12, 'triangle', 0.14); tone(1320, 0.16, 'triangle', 0.14, null, 0.1); noise(0.2, 0.12, 900); },
  hook(perfect) { tone(perfect ? 1046 : 784, 0.18, 'triangle', 0.15); if (perfect) tone(1568, 0.25, 'triangle', 0.13, null, 0.1); },
  reelTick() { tone(1900, 0.03, 'square', 0.025); },
  surge() { tone(160, 0.35, 'sawtooth', 0.06, 90); noise(0.3, 0.08, 500); },
  snap() { noise(0.15, 0.2, 2400); tone(1200, 0.3, 'sine', 0.1, 200); },
  escape() { tone(520, 0.4, 'sine', 0.09, 240); noise(0.3, 0.1, 650); },
  catchFish(rarity) {
    const base = [523, 587, 659, 784, 1046][rarity] || 523;
    [0, 4, 7, 12].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.28, 'triangle', 0.13, null, i * 0.09));
    noise(0.45, 0.16, 750);
  },
  coin() { tone(1568, 0.12, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.07); },
  bell() { tone(659, 1.1, 'sine', 0.12); tone(988, 0.8, 'sine', 0.05, null, 0.02); },
  ui() { tone(700, 0.06, 'triangle', 0.06); },
  quest() { [659, 784, 988].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, null, i * 0.1)); },
};
