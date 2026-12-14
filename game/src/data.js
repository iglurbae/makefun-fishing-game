// Duskline — data tables: the fourteen fish of Embermere Lake, the market
// stall's upgrades, the daily quests and the sky's colour stops. Everything
// here is original to this game; the simulation in world.js reads these
// tables and the painter in render.js colours from them.

// rarity: 0 common, 1 uncommon, 2 rare, 3 legendary.
// depth: where the species cruises, 0 just under the surface, 1 the lake bed.
// hours: [from, to] in game-clock hours when it feeds hardest.
// kg: [min, max] weight; coinsPerKg: market price; fight: 0..1 stubbornness.
export const SPECIES = [
  { id: 'minnow',   name: 'Silver Minnow',   rarity: 0, weight: 26, depth: 0.15, hours: [6, 20],  kg: [0.1, 0.4],  coinsPerKg: 14,  fight: 0.08, body: '#b9d6e2', belly: '#eef7fa', fin: '#7fb2c9', pattern: 'plain' },
  { id: 'perch',    name: 'Amber Perch',     rarity: 0, weight: 22, depth: 0.35, hours: [6, 19],  kg: [0.3, 1.1],  coinsPerKg: 22,  fight: 0.22, body: '#d99a3d', belly: '#f6ddae', fin: '#a86a1e', pattern: 'bars' },
  { id: 'roach',    name: 'Ember Roach',     rarity: 0, weight: 20, depth: 0.3,  hours: [7, 18],  kg: [0.2, 0.9],  coinsPerKg: 18,  fight: 0.18, body: '#c96f4a', belly: '#f2c9a8', fin: '#96502f', pattern: 'scales' },
  { id: 'bream',    name: 'Pale Bream',      rarity: 0, weight: 16, depth: 0.55, hours: [6, 21],  kg: [0.5, 1.8],  coinsPerKg: 20,  fight: 0.3,  body: '#a8b8a0', belly: '#e6ecdc', fin: '#72856a', pattern: 'plain' },
  { id: 'pike',     name: 'Reed Pike',       rarity: 1, weight: 11, depth: 0.4,  hours: [6, 12],  kg: [1.2, 4.5],  coinsPerKg: 34,  fight: 0.62, body: '#5d7d4a', belly: '#cfdcb4', fin: '#3d5730', pattern: 'spots', long: true },
  { id: 'trout',    name: 'Speckled Trout',  rarity: 1, weight: 11, depth: 0.25, hours: [6, 11],  kg: [0.6, 2.4],  coinsPerKg: 42,  fight: 0.55, body: '#8a9a7b', belly: '#f0e6cf', fin: '#c46a5a', pattern: 'speckle' },
  { id: 'carp',     name: 'Old Mill Carp',   rarity: 1, weight: 10, depth: 0.7,  hours: [9, 20],  kg: [1.5, 6.0],  coinsPerKg: 26,  fight: 0.58, body: '#9a7b4f', belly: '#e8d5ae', fin: '#6e5735', pattern: 'scales' },
  { id: 'catfish',  name: 'Dusk Catfish',    rarity: 1, weight: 8,  depth: 0.85, hours: [17, 22], kg: [2.0, 8.0],  coinsPerKg: 30,  fight: 0.7,  body: '#4c5a6e', belly: '#aebccb', fin: '#33404f', pattern: 'plain', whiskers: true },
  { id: 'koi',      name: 'Lantern Koi',     rarity: 2, weight: 5,  depth: 0.3,  hours: [16, 21], kg: [0.8, 3.0],  coinsPerKg: 90,  fight: 0.5,  body: '#e8e2d4', belly: '#ffffff', fin: '#d95f43', pattern: 'patches' },
  { id: 'sturgeon', name: 'Stone Sturgeon',  rarity: 2, weight: 4,  depth: 0.9,  hours: [6, 22],  kg: [4.0, 14.0], coinsPerKg: 55,  fight: 0.88, body: '#6b7076', belly: '#c9ced2', fin: '#484d52', pattern: 'plates', long: true },
  { id: 'eel',      name: 'Glass Eel',       rarity: 2, weight: 4,  depth: 0.65, hours: [19, 22], kg: [0.4, 1.6],  coinsPerKg: 110, fight: 0.66, body: '#9fd8d2', belly: '#e2fbf6', fin: '#5fa8a2', pattern: 'glow', long: true },
  { id: 'salmon',   name: 'Copper Salmon',   rarity: 2, weight: 4,  depth: 0.35, hours: [6, 10],  kg: [2.0, 7.0],  coinsPerKg: 68,  fight: 0.8,  body: '#b06a52', belly: '#f0d9c8', fin: '#7d4634', pattern: 'speckle' },
  { id: 'moonkoi',  name: 'Moonkoi',         rarity: 3, weight: 1.2, depth: 0.2, hours: [20, 22], kg: [1.0, 3.5],  coinsPerKg: 240, fight: 0.72, body: '#aebfe8', belly: '#f4f8ff', fin: '#6f87c4', pattern: 'glow' },
  { id: 'king',     name: 'The Ember King',  rarity: 3, weight: 0.7, depth: 0.6, hours: [17, 21], kg: [6.0, 18.0], coinsPerKg: 200, fight: 0.97, body: '#c23b2e', belly: '#f6c177', fin: '#7e2118', pattern: 'crown' },
];

// Three spots to read before casting (Q/E): each holds its own fish, and
// the lure depth (W/S) must match where those fish cruise or bites crawl.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', x: 540, hint: 'pike · perch · roach', fish: ['pike', 'perch', 'roach', 'minnow', 'koi'] },
  { id: 'open', name: 'Open Water', x: 800, hint: 'trout · salmon · bream', fish: ['trout', 'salmon', 'bream', 'koi', 'moonkoi'] },
  { id: 'deep', name: 'Deep Channel', x: 1060, hint: 'sturgeon · catfish · legends', fish: ['sturgeon', 'catfish', 'carp', 'eel', 'king'] },
];
export const LURE_DEPTHS = [
  { name: 'Surface lure', depth: 0.18 },
  { name: 'Mid lure', depth: 0.45 },
  { name: 'Bottom lure', depth: 0.82 },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const RARITY_COLOURS = ['#b9c9d4', '#8fd18a', '#6fb7ff', '#ffc857'];

// Four upgrade tracks at the market stall, three steps each. `effect` is
// read by world.js; prices are in coins and deliberately reachable in a day.
export const UPGRADES = [
  { id: 'rod',   name: 'Rod',   steps: ['Willow Wand', 'Split-Cane Rod', 'Carbon Lark', 'Master’s Rod'],
    prices: [60, 140, 300], blurb: 'Longer casts, faster reeling.' },
  { id: 'line',  name: 'Line',  steps: ['Twine', 'Braided Silk', 'Spiderwire', 'Dragon Gut'],
    prices: [50, 120, 260], blurb: 'A higher tension limit before it snaps.' },
  { id: 'bait',  name: 'Bait',  steps: ['Bread Crumb', 'Worm Tin', 'Glow Grubs', 'Moon Moths'],
    prices: [45, 110, 240], blurb: 'Quicker bites, rarer visitors.' },
  { id: 'charm', name: 'Charm', steps: ['Bare Hook', 'Copper Spoon', 'Pearl Lure', 'Ember Charm'],
    prices: [55, 130, 280], blurb: 'Heavier fish, better prices at market.' },
];

// One quest is drawn each morning; finishing it pays a bonus at day's end.
export const QUESTS = [
  { id: 'haul',   text: 'Land 10 fish today',           target: 10,  metric: 'count', bonus: 110 },
  { id: 'weight', text: 'Land 25 kg of fish',           target: 25,  metric: 'kg',    bonus: 140 },
  { id: 'worth',  text: 'Catch 900 coins’ worth',       target: 900, metric: 'worth', bonus: 180 },
  { id: 'rare',   text: 'Land a Rare or better fish',   target: 1,   metric: 'rare',  bonus: 120 },
  { id: 'heavy',  text: 'Land one fish over 4 kg',      target: 4,   metric: 'best',  bonus: 110 },
];

// Sky stops across the day: [hour, skyTop, skyLow, sunColour, waterTop, waterDeep, hillFar, hillNear]
export const SKY_STOPS = [
  [6,    '#7fb0d8', '#f6d9a8', '#ffd98a', '#5d93ad', '#2c5a74', '#7d9b8a', '#4d7263'],
  [9,    '#6db3e8', '#cfeaf5', '#fff3b0', '#4f9db8', '#22607e', '#7fae94', '#4a7d64'],
  [13,   '#5aa7e0', '#d8f0f2', '#fff8c8', '#45a0b5', '#1d5f7c', '#82b096', '#4c8066'],
  [16.5, '#6d9fd0', '#f2ddae', '#ffdf94', '#558fa8', '#265a74', '#7d9b84', '#476f5c'],
  [18.7, '#5a6fae', '#f6a86b', '#ffb35c', '#4d7d9c', '#234e68', '#6d7f7c', '#3d5c50'],
  [20,   '#3d4a7d', '#e07856', '#ff8a4d', '#3c6584', '#1b405c', '#556a6e', '#304a42'],
  [21.2, '#1d2a52', '#5a4a72', '#f2ead8', '#2c4f6e', '#14324c', '#3d4f58', '#243c36'],
  [22,   '#141f42', '#423a63', '#f2ead8', '#264663', '#102a42', '#354652', '#1f342e'],
];

export const DAY_START = 6 * 60;    // 06:00 in minutes
export const DAY_END = 22 * 60;     // 22:00, lanterns out
export const WATER_Y = 432;         // the waterline on the 1280x720 canvas
export const DOCK_X = 212;          // where the angler stands
