// species.js — the lake's fish, spots, baits, gear and the shape of a day.
// Everything the ledger knows about what swims where, and when.

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    x0: 400, x1: 650, depth: 'shallow · warm',
    blurb: 'Sun-warmed reeds. Panfish gather here at first light.',
  },
  {
    id: 'pine', name: 'Fallen Pine', key: '2',
    x0: 670, x1: 920, depth: 'cover · snags',
    blurb: 'A drowned pine. Ambush fish hold in its branches.',
  },
  {
    id: 'channel', name: 'Deep Channel', key: '3',
    x0: 940, x1: 1225, depth: 'deep · cold',
    blurb: 'The old river bed. Big, slow fish cruise the drop-off.',
  },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', key: 'Q', price: 0, stock: Infinity,
    blurb: 'Honest bait. Everything nibbles it, nothing craves it.' },
  { id: 'spinner', name: 'Brass Spinner', key: 'W', price: 6, stock: 0,
    blurb: 'Flash and thump. Pike and bass cannot leave it alone.' },
  { id: 'fly', name: 'Dawn Fly', key: 'E', price: 5, stock: 0,
    blurb: 'A feather on a hook. Trout rise to it at dawn and dusk.' },
  { id: 'jig', name: 'Glow Jig', key: 'R', price: 8, stock: 0,
    blurb: 'Sinks glowing into the deep. Walleye and catfish hunt it.' },
];

// pattern: stripes | spots | bars | plain | scales | mottled
// shape:   deep (tall panfish) | sleek (trout) | long (pike) | heavy (carp/cat)
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', shape: 'deep', pattern: 'bars',
    body: '#3e7d8c', belly: '#d9c27a', fin: '#2c5a68', accent: '#1d3f57',
    minCm: 14, maxCm: 26, baseValue: 4, fight: 0.35, rarity: 10,
    spots: { reeds: 5, pine: 2, channel: 0.4 },
    baits: { worm: 3, fly: 1.6, spinner: 0.5, jig: 0.4 },
    times: { dawn: 1.4, morning: 1.6, noon: 1.2, golden: 1.2, dusk: 0.7 } },
  { id: 'perch', name: 'Yellow Perch', shape: 'sleek', pattern: 'stripes',
    body: '#c9a83c', belly: '#f0e3b0', fin: '#d96f32', accent: '#4a3d16',
    minCm: 18, maxCm: 34, baseValue: 7, fight: 0.45, rarity: 9,
    spots: { reeds: 4, pine: 3, channel: 1 },
    baits: { worm: 2.6, spinner: 1.8, jig: 1.4, fly: 0.6 },
    times: { dawn: 1.3, morning: 1.5, noon: 1.1, golden: 1.3, dusk: 0.8 } },
  { id: 'crappie', name: 'Black Crappie', shape: 'deep', pattern: 'mottled',
    body: '#7d8f7a', belly: '#e6e8d8', fin: '#55684f', accent: '#2e3d2c',
    minCm: 20, maxCm: 38, baseValue: 9, fight: 0.5, rarity: 7,
    spots: { reeds: 2.5, pine: 4.5, channel: 1 },
    baits: { worm: 2, jig: 2.2, spinner: 1.2, fly: 0.8 },
    times: { dawn: 1.6, morning: 1.1, noon: 0.6, golden: 1.4, dusk: 1.8 } },
  { id: 'rainbow', name: 'Rainbow Trout', shape: 'sleek', pattern: 'spots',
    body: '#6f9a8d', belly: '#eef0e2', fin: '#55796c', accent: '#c96a7d',
    minCm: 24, maxCm: 48, baseValue: 14, fight: 0.75, rarity: 6,
    spots: { reeds: 1.2, pine: 2.5, channel: 3 },
    baits: { fly: 3.4, worm: 1.4, spinner: 1.6, jig: 0.5 },
    times: { dawn: 2, morning: 1.3, noon: 0.5, golden: 1.8, dusk: 1.6 } },
  { id: 'bass', name: 'Largemouth Bass', shape: 'heavy', pattern: 'plain',
    body: '#5d7d3c', belly: '#e8ecc8', fin: '#47612d', accent: '#2e4420',
    minCm: 28, maxCm: 55, baseValue: 16, fight: 0.85, rarity: 6,
    spots: { reeds: 3, pine: 4.5, channel: 1.2 },
    baits: { spinner: 3, worm: 1.8, jig: 1.4, fly: 0.7 },
    times: { dawn: 1.5, morning: 1.4, noon: 0.8, golden: 1.6, dusk: 1.2 } },
  { id: 'walleye', name: 'Walleye', shape: 'sleek', pattern: 'mottled',
    body: '#8a7d4a', belly: '#e9e2c4', fin: '#6d6138', accent: '#4c4224',
    minCm: 32, maxCm: 62, baseValue: 20, fight: 0.8, rarity: 4.5,
    spots: { reeds: 0.5, pine: 1.5, channel: 5 },
    baits: { jig: 3.2, worm: 1.6, spinner: 1.2, fly: 0.3 },
    times: { dawn: 1.4, morning: 0.7, noon: 0.4, golden: 1.6, dusk: 2.2 } },
  { id: 'brown', name: 'Brown Trout', shape: 'sleek', pattern: 'spots',
    body: '#9a7434', belly: '#f2e3bc', fin: '#7a5a26', accent: '#5c3a1a',
    minCm: 30, maxCm: 58, baseValue: 22, fight: 0.9, rarity: 4,
    spots: { reeds: 0.8, pine: 3, channel: 3.4 },
    baits: { fly: 3, spinner: 1.8, worm: 1.2, jig: 0.6 },
    times: { dawn: 1.8, morning: 1, noon: 0.4, golden: 1.9, dusk: 1.7 } },
  { id: 'pike', name: 'Northern Pike', shape: 'long', pattern: 'spots',
    body: '#5f7a3a', belly: '#e4e8c0', fin: '#c96a32', accent: '#33451e',
    minCm: 45, maxCm: 92, baseValue: 26, fight: 1.05, rarity: 4,
    spots: { reeds: 1.6, pine: 4.2, channel: 2.2 },
    baits: { spinner: 3.4, worm: 0.9, jig: 1.6, fly: 0.5 },
    times: { dawn: 1.3, morning: 1.5, noon: 0.9, golden: 1.4, dusk: 1 } },
  { id: 'carp', name: 'Common Carp', shape: 'heavy', pattern: 'scales',
    body: '#a8834a', belly: '#ecd9a8', fin: '#8a6836', accent: '#6d5026',
    minCm: 40, maxCm: 80, baseValue: 18, fight: 1.0, rarity: 4.5,
    spots: { reeds: 3.4, pine: 1.6, channel: 2.6 },
    baits: { worm: 3, jig: 0.8, fly: 0.4, spinner: 0.4 },
    times: { dawn: 1.1, morning: 1.2, noon: 1.3, golden: 1.2, dusk: 1 } },
  { id: 'catfish', name: 'Channel Catfish', shape: 'heavy', pattern: 'plain',
    body: '#5d6d7d', belly: '#dfe6ea', fin: '#46545f', accent: '#2f3a42',
    minCm: 38, maxCm: 78, baseValue: 24, fight: 1.1, rarity: 3.6,
    spots: { reeds: 0.8, pine: 1.8, channel: 4.6 },
    baits: { jig: 2.8, worm: 2.2, spinner: 0.7, fly: 0.2 },
    times: { dawn: 1, morning: 0.6, noon: 0.5, golden: 1.3, dusk: 2.4 } },
  { id: 'musky', name: 'Muskellunge', shape: 'long', pattern: 'bars',
    body: '#7d8a5a', belly: '#ecefc8', fin: '#b85c38', accent: '#45502c',
    minCm: 65, maxCm: 118, baseValue: 55, fight: 1.35, rarity: 1.1,
    spots: { reeds: 0.6, pine: 2.6, channel: 2.4 },
    baits: { spinner: 3.6, jig: 1.8, worm: 0.4, fly: 0.6 },
    times: { dawn: 1.4, morning: 1.1, noon: 0.6, golden: 1.7, dusk: 1.3 } },
  { id: 'koi', name: 'Golden Koi', shape: 'heavy', pattern: 'scales',
    body: '#e8a83c', belly: '#fdf0c8', fin: '#f5c86a', accent: '#b87a1e',
    minCm: 35, maxCm: 62, baseValue: 90, fight: 0.95, rarity: 0.55,
    spots: { reeds: 2.2, pine: 1, channel: 0.8 },
    baits: { worm: 2.4, fly: 1.8, jig: 0.5, spinner: 0.3 },
    times: { dawn: 2.2, morning: 0.8, noon: 0.5, golden: 2.4, dusk: 1.2 } },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod',
    levels: ['Willow Switch', 'Split Cane', 'Graphite Pro', 'Tournament Blank'],
    prices: [0, 45, 110, 220],
    effect: 'Longer casts reach deeper water' },
  { id: 'reel', name: 'Reel', icon: 'reel',
    levels: ['Tin Spool', 'Smooth Drag', 'Sealed Bearings', 'Precision Drag'],
    prices: [0, 40, 95, 190],
    effect: 'Faster retrieve, gentler tension' },
  { id: 'line', name: 'Line', icon: 'line',
    levels: ['Cotton Twine', 'Braided 8lb', 'Braided 14lb', 'Titanium Leader'],
    prices: [0, 35, 85, 170],
    effect: 'Holds longer at full tension' },
  { id: 'creel', name: 'Creel', icon: 'creel',
    levels: ['Canvas Sack', 'Wicker Creel', 'Lined Basket', 'Live Well'],
    prices: [0, 30, 70, 140],
    effect: 'Room for more fish each day' },
];

export const CREEL_CAPACITY = [6, 9, 13, 18];
export const ROD_REACH = [0.78, 0.88, 0.96, 1.05];   // fraction of lake width
export const REEL_SPEED = [1, 1.18, 1.38, 1.6];
export const LINE_GRACE = [0.65, 0.95, 1.3, 1.8];    // seconds at redline

export const PHASES = [
  { id: 'dawn', name: 'Dawn', from: 5.5, to: 7.5 },
  { id: 'morning', name: 'Morning', from: 7.5, to: 11 },
  { id: 'noon', name: 'Midday', from: 11, to: 15 },
  { id: 'golden', name: 'Golden Hour', from: 15, to: 18 },
  { id: 'dusk', name: 'Dusk', from: 18, to: 20 },
];

export const WEATHERS = [
  { id: 'calm', name: 'Calm & Clear', bite: 1, blurb: 'Glass water. Fish see everything — read the bobber.' },
  { id: 'breezy', name: 'Light Breeze', bite: 1.15, blurb: 'A riffle on the surface. Fish feed bolder.' },
  { id: 'overcast', name: 'Overcast', bite: 1.3, blurb: 'Grey light all day. The lake stays hungry.' },
  { id: 'rain', name: 'Soft Rain', bite: 1.45, blurb: 'Rain rings everywhere. Big fish move shallow.' },
];

export function phaseAt(hour) {
  for (const p of PHASES) if (hour >= p.from && hour < p.to) return p;
  return PHASES[PHASES.length - 1];
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
