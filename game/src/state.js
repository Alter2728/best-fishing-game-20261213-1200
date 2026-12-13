// Game state: one harbour day, 06:00 to 19:00, plus everything it earns.
import { makeRng } from './rng.js';
import { SPECIES, SPOTS, BAITS, WEATHERS } from './fish-data.js';

export const DAY_START = 6 * 60, DAY_END = 19 * 60; // minutes
export const DAY_SECONDS = 330; // a full day in about five and a half minutes

export function createGame(seed) {
  const rng = makeRng(seed);
  const G = {
    seed, rng,
    screen: 'title', // title | play | dayend
    overlay: null, // help | pause | shop | log
    phase: 'idle', // idle | charging | casting | waiting | bite | reeling | caught | toast
    clock: DAY_START, day: 1,
    weather: WEATHERS[0], weatherTimer: 0,
    spot: 'pier', bait: 'worm',
    baitStock: { worm: 12, lure: 3, shrimp: 1 },
    coins: 30, earnedToday: 0,
    gear: { rod: 0, line: 0, reel: 0, lantern: 0 },
    catches: [], // {speciesId, kg, coins, clock}
    log: {}, // speciesId -> {count, bestKg}
    quests: [],
    power: 0, powerDir: 1,
    castZone: 1, bobber: null, castT: 0,
    biteTimer: 0, biteWindow: 0, nibbles: 0,
    hooked: null, // {species, kg, coins, distance, tension, stamina, surge, surgeWarn, slack}
    lastCatch: null, toast: '', toastT: 0,
    message: 'Hold SPACE to charge your cast.',
    splash: [], ripples: [], shadows: [],
    time: 0, muted: false, newSpecies: false, hookGrade: '',
    best: loadBest(),
  };
  G.quests = rollQuests(G);
  for (let i = 0; i < 7; i++) G.shadows.push(newShadow(G, true));
  return G;
}

function loadBest() {
  try { return JSON.parse(localStorage.getItem('duskline-best') || 'null'); } catch { return null; }
}
export function saveBest(G) {
  const rec = { coins: G.earnedToday, catches: G.catches.length, kg: +totalKg(G).toFixed(1), species: Object.keys(G.log).length };
  if (!G.best || rec.coins > G.best.coins) {
    G.best = rec;
    try { localStorage.setItem('duskline-best', JSON.stringify(rec)); } catch { /* private mode */ }
  }
  return rec;
}

export function totalKg(G) { return G.catches.reduce((s, c) => s + c.kg, 0); }
export function clockLabel(G) {
  const h = Math.floor(G.clock / 60), m = Math.floor(G.clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function dayPart(G) {
  if (G.clock < 8.5 * 60) return 'dawn';
  if (G.clock > 16.5 * 60) return 'dusk';
  return 'day';
}
export function spotOf(G) { return SPOTS.find((s) => s.id === G.spot); }
export function baitOf(G) { return BAITS.find((b) => b.id === G.bait); }

export function newShadow(G, anywhere = false) {
  return {
    x: anywhere ? G.rng.range(430, 1240) : G.rng.range(900, 1280),
    y: G.rng.range(500, 665), v: G.rng.range(9, 30) * (G.rng.chance(0.5) ? 1 : -1),
    size: G.rng.range(16, 44), phase: G.rng.range(0, 6.28), curious: 0,
  };
}

const QUEST_POOL = [
  { id: 'q5', text: 'Catch 5 fish today', goal: 5, reward: 40, metric: (G) => G.catches.length },
  { id: 'qrare', text: 'Catch a Rare (or better) fish', goal: 1, reward: 60, metric: (G) => G.catches.filter((c) => speciesOf(c).rarity >= 2).length },
  { id: 'qearn', text: 'Earn 180 coins today', goal: 180, reward: 50, metric: (G) => G.earnedToday },
  { id: 'qkg', text: 'Land 8 kg of fish', goal: 8, reward: 55, metric: (G) => Math.floor(totalKg(G)) },
  { id: 'qspecies', text: 'Log 4 different species', goal: 4, reward: 65, metric: (G) => Object.keys(G.log).length },
  { id: 'qdeep', text: 'Catch 2 fish in the Deep Channel', goal: 2, reward: 55, metric: (G) => G.catches.filter((c) => c.spot === 'deep').length },
  { id: 'qdusk', text: 'Catch 2 fish after 16:30', goal: 2, reward: 50, metric: (G) => G.catches.filter((c) => c.clock > 16.5 * 60).length },
];
export function speciesOf(catchRec) { return SPECIES.find((s) => s.id === catchRec.speciesId); }
function rollQuests(G) {
  const pool = [...QUEST_POOL];
  const out = [];
  for (let i = 0; i < 3; i++) out.push({ ...pool.splice(Math.floor(G.rng.next() * pool.length), 1)[0], done: false });
  return out;
}
export function checkQuests(G) {
  const finished = [];
  for (const q of G.quests) {
    if (!q.done && q.metric(G) >= q.goal) { q.done = true; G.coins += q.reward; finished.push(q); }
  }
  return finished;
}
