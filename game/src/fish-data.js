// Species, spots, baits and gear: the whole harbour's catalogue in one table.
// Rarity: 0 Common, 1 Uncommon, 2 Rare, 3 Epic, 4 Legendary.
// time: 'dawn' | 'day' | 'dusk' | 'any' — when the species feeds best.
// zone: cast distance it haunts, 0 near / 1 mid / 2 far. depth in metres.
export const RARITY = [
  { name: 'Common', color: '#b8c7ce', mult: 1 },
  { name: 'Uncommon', color: '#7fd08a', mult: 1.8 },
  { name: 'Rare', color: '#5fb6e8', mult: 3.2 },
  { name: 'Epic', color: '#c792ea', mult: 6 },
  { name: 'Legendary', color: '#ffc857', mult: 14 },
];

export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', rarity: 0, spots: ['pier', 'reed'], zone: 0, depth: 1, kg: [0.05, 0.3], base: 4, strength: 0.5, time: 'any', body: '#c9d6dd', belly: '#eef4f6', fin: '#8fa8b3', pattern: 'plain', blurb: 'Flashes like a dropped coin in the shallows.' },
  { id: 'perch', name: 'Amber Perch', rarity: 0, spots: ['pier', 'reed'], zone: 1, depth: 2, kg: [0.2, 0.9], base: 8, strength: 0.8, time: 'day', body: '#d99a3d', belly: '#f4d9a8', fin: '#a86a24', pattern: 'stripes', blurb: 'Bold orange bars, bolder appetite.' },
  { id: 'roach', name: 'Reed Roach', rarity: 0, spots: ['reed'], zone: 0, depth: 1, kg: [0.15, 0.7], base: 7, strength: 0.7, time: 'dawn', body: '#9db38a', belly: '#e3ecd4', fin: '#6d8560', pattern: 'plain', blurb: 'Lives its whole life between the reed stems.' },
  { id: 'mackerel', name: 'Harbour Mackerel', rarity: 0, spots: ['pier', 'deep'], zone: 2, depth: 3, kg: [0.3, 1.2], base: 10, strength: 1.0, time: 'day', body: '#4e7f9e', belly: '#dcebf2', fin: '#33586e', pattern: 'stripes', blurb: 'A blue torpedo that never swims alone.' },
  { id: 'catfish', name: 'Mudwhisker Catfish', rarity: 1, spots: ['reed', 'deep'], zone: 1, depth: 5, kg: [0.8, 3.4], base: 16, strength: 1.4, time: 'dusk', body: '#6b6257', belly: '#b3a893', fin: '#4a4238', pattern: 'whiskers', blurb: 'Tastes the riverbed with its whiskers.' },
  { id: 'trout', name: 'Glass Trout', rarity: 1, spots: ['reed', 'deep'], zone: 2, depth: 3, kg: [0.4, 1.8], base: 18, strength: 1.3, time: 'dawn', body: '#7fb5a8', belly: '#e8f2ec', fin: '#4f8577', pattern: 'spots', blurb: 'So clear you can watch its heart beat.' },
  { id: 'pike', name: 'Longjaw Pike', rarity: 1, spots: ['reed'], zone: 2, depth: 2, kg: [0.9, 4.2], base: 20, strength: 1.7, time: 'day', body: '#5d7a4a', belly: '#d8e2c4', fin: '#3e5530', pattern: 'spots', blurb: 'An ambush with teeth at both ends of the story.' },
  { id: 'cod', name: 'Lantern Cod', rarity: 1, spots: ['deep', 'pier'], zone: 2, depth: 8, kg: [0.7, 3.0], base: 19, strength: 1.2, time: 'dusk', body: '#8a6f4d', belly: '#e6d3ae', fin: '#5f4a30', pattern: 'spots', blurb: 'Carries a soft light under its chin.' },
  { id: 'koi', name: 'Ember Koi', rarity: 2, spots: ['pier', 'reed'], zone: 1, depth: 2, kg: [0.6, 2.6], base: 34, strength: 1.5, time: 'dusk', body: '#e86a3d', belly: '#fde8d8', fin: '#b94a24', pattern: 'patches', blurb: 'A drifting ember that grants no wishes, only coins.' },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 2, spots: ['deep'], zone: 2, depth: 10, kg: [3, 11], base: 42, strength: 2.3, time: 'any', body: '#7d8a96', belly: '#cfd8de', fin: '#55626c', pattern: 'plates', blurb: 'Older than the pier, and twice as stubborn.' },
  { id: 'eel', name: 'Violet Eel', rarity: 2, spots: ['deep', 'reed'], zone: 1, depth: 6, kg: [0.5, 2.2], base: 36, strength: 1.9, time: 'dusk', body: '#7a5fa8', belly: '#cdbce8', fin: '#523d78', pattern: 'eel', blurb: 'Ties itself in knots to shake the hook.' },
  { id: 'marlin', name: 'Sailfin Marlin', rarity: 3, spots: ['deep'], zone: 2, depth: 6, kg: [6, 24], base: 80, strength: 3.0, time: 'day', body: '#3d6fb8', belly: '#dbe9f8', fin: '#274a7d', pattern: 'sail', blurb: 'Leaps first, asks questions later.' },
  { id: 'moonfish', name: 'Moonfish', rarity: 3, spots: ['pier', 'deep'], zone: 2, depth: 4, kg: [1.2, 4.5], base: 88, strength: 2.0, time: 'dusk', body: '#cfd6f2', belly: '#f4f6ff', fin: '#93a2d8', pattern: 'round', blurb: 'Round and pale, it rises with the evening.' },
  { id: 'golden', name: 'The Gilded Carp', rarity: 4, spots: ['reed', 'pier', 'deep'], zone: 1, depth: 3, kg: [2, 6], base: 160, strength: 2.6, time: 'dawn', body: '#f2b83d', belly: '#ffe9b0', fin: '#c78a1d', pattern: 'patches', blurb: 'One per harbour. The harbour keeps count.' },
];

export const SPOTS = [
  { id: 'pier', name: 'Lantern Pier', depth: '1–4 m', note: 'Shallow, friendly, koi at dusk.', hue: 0 },
  { id: 'reed', name: 'Reed Bend', depth: '1–6 m', note: 'Pike ambushes, dawn roach.', hue: 1 },
  { id: 'deep', name: 'Deep Channel', depth: '5–12 m', note: 'Sturgeon and marlin country.', hue: 2 },
];

export const BAITS = [
  { id: 'worm', name: 'Worm', price: 2, note: 'Reliable. Everything bites.', rareBoost: 0, biteSpeed: 1 },
  { id: 'lure', name: 'Shiny Lure', price: 6, note: 'Faster bites, pike & marlin love it.', rareBoost: 0.35, biteSpeed: 1.5 },
  { id: 'shrimp', name: 'Glow Shrimp', price: 12, note: 'Dusk magic: rare fish rise to it.', rareBoost: 0.9, biteSpeed: 1.15 },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', levels: ['Bamboo Rod', 'Cork & Carbon', 'Harbour Master', 'Duskline Pro'], prices: [60, 140, 300], note: 'Cast farther, bend without breaking.' },
  { id: 'line', name: 'Line', levels: ['Twine', 'Braided 8 kg', 'Braided 15 kg', 'Ghost Silk'], prices: [50, 120, 260], note: 'Higher tension before the snap.' },
  { id: 'reel', name: 'Reel', levels: ['Hand Spool', 'Smooth Reel', 'Tournament Reel', 'Tide Engine'], prices: [55, 130, 280], note: 'Wind fish in faster.' },
  { id: 'lantern', name: 'Lantern', levels: ['No Lantern', 'Oil Lantern', 'Storm Lantern', 'Moon Lantern'], prices: [45, 110, 240], note: 'Rare fish gather in its light at dusk.' },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀', bite: 1, rare: 0 },
  { id: 'overcast', name: 'Overcast', icon: '☁', bite: 1.25, rare: 0.15 },
  { id: 'rain', name: 'Rain', icon: '☂', bite: 1.45, rare: 0.3 },
  { id: 'wind', name: 'Windy', icon: '≋', bite: 0.85, rare: 0.1 },
];
