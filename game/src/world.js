// world.js — game state, seeded randomness, the catch table and the economy.
// Pure logic: nothing here draws, so the same state can be staged for shots.

import {
  SPOTS, BAITS, SPECIES, GEAR, CREEL_CAPACITY, WEATHERS, phaseAt, speciesById,
} from './species.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HORIZON_Y = 302;
export const DOCK_Y = 486;
export const ANGLER_X = 196;
export const DAY_START = 5.5;
export const DAY_END = 20;
export const CAST_MINUTES = 32;

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed = 7) {
  const rng = makeRng(seed);
  return {
    rng,
    seed,
    time: 0,                    // seconds since load, drives animation
    day: 1,
    clock: DAY_START,           // hour of day, 5.5 .. 20
    weather: WEATHERS[0],
    coins: 24,
    spotIndex: 1,
    baitIndex: 0,
    baitStock: { spinner: 3, fly: 3, jig: 2 },
    gear: { rod: 0, reel: 0, line: 0, creel: 0 },
    creel: [],                  // today's unsold fish
    log: [],                    // every fish landed today (sold or not)
    totalCaught: 0,
    bestFish: null,
    lifetimeCoins: 0,
    phase: 'aim',               // aim|charging|casting|waiting|fight|landed|dayEnd
    overlay: null,              // null|'log'|'shop'|'help'
    message: 'Pick a spot, aim with the mouse, hold to cast.',
    messageUntil: 0,
    aimX: 790,
    power: 0,
    powerDir: 1,
    bobber: null,               // {x,y,vx,vy,landed,dip}
    wait: null,                 // bite scheduling while waiting
    fight: null,                // the hooked fish and the tension game
    landedCard: null,           // {fish, until}
    particles: [],
    ripples: [],
    ambientFish: makeAmbientFish(rng),
    birds: [],
    nextBirdAt: 3,
    paused: false,
    shotMode: null,
  };
}

function makeAmbientFish(rng) {
  const fish = [];
  for (let i = 0; i < 9; i += 1) {
    fish.push({
      x: 380 + rng() * 840,
      y: 360 + rng() * 300,
      dir: rng() > 0.5 ? 1 : -1,
      speed: 14 + rng() * 30,
      size: 26 + rng() * 44,
      wobble: rng() * Math.PI * 2,
      species: SPECIES[Math.floor(rng() * 8)].id,
    });
  }
  return fish;
}

export function currentSpot(state) { return SPOTS[state.spotIndex]; }
export function currentBait(state) { return BAITS[state.baitIndex]; }
export function currentPhase(state) { return phaseAt(state.clock); }
export function creelCapacity(state) { return CREEL_CAPACITY[state.gear.creel]; }
export function creelValue(state) {
  return state.creel.reduce((sum, f) => sum + f.value, 0);
}
export function dayValue(state) {
  return state.log.reduce((sum, f) => sum + f.value, 0);
}

export function spotAtX(x) {
  for (let i = 0; i < SPOTS.length; i += 1) {
    if (x >= SPOTS[i].x0 - 30 && x <= SPOTS[i].x1 + 30) return i;
  }
  return x < SPOTS[0].x0 ? 0 : SPOTS.length - 1;
}

export function formatClock(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

// Weighted species roll: spot, bait, time of day and weather all matter,
// and casting far into a spot reaches its bigger, warier fish.
export function rollCatch(state, castX) {
  const spot = SPOTS[spotAtX(castX)];
  const bait = currentBait(state);
  const phase = currentPhase(state).id;
  const depthBonus = 0.75 + 0.5 * ((castX - spot.x0) / Math.max(1, spot.x1 - spot.x0));
  let total = 0;
  const weights = SPECIES.map((s) => {
    const w = s.rarity
      * (s.spots[spot.id] ?? 0.2)
      * (s.baits[bait.id] ?? 0.4)
      * (s.times[phase] ?? 1)
      * state.weather.bite;
    total += w;
    return w;
  });
  let roll = state.rng() * total;
  let species = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) { species = SPECIES[i]; break; }
  }
  // Size: mostly modest, occasionally a story. Rod reach nudges it up.
  const t = Math.pow(state.rng(), 1.7) * depthBonus;
  const cm = Math.round(species.minCm + (species.maxCm - species.minCm) * Math.min(1, t));
  const kg = Math.max(0.08, Math.pow(cm / 100, 3) * (species.shape === 'long' ? 7.5 : 11));
  const sizeFrac = (cm - species.minCm) / Math.max(1, species.maxCm - species.minCm);
  const value = Math.max(2, Math.round(species.baseValue * (0.55 + sizeFrac * 1.5)));
  return {
    speciesId: species.id,
    name: species.name,
    cm,
    kg: Math.round(kg * 100) / 100,
    value,
    fight: species.fight * (0.7 + sizeFrac * 0.7),
    spotName: spot.name,
    phaseName: currentPhase(state).name,
    trophy: sizeFrac > 0.82,
  };
}

export function recordCatch(state, fish) {
  state.log.push(fish);
  state.totalCaught += 1;
  if (!state.bestFish || fish.value > state.bestFish.value) state.bestFish = fish;
  if (state.creel.length < creelCapacity(state)) {
    state.creel.push(fish);
    return 'kept';
  }
  return 'released'; // creel full: admired, logged, let go
}

export function advanceClock(state, minutes) {
  state.clock = Math.min(DAY_END, state.clock + minutes / 60);
  return state.clock >= DAY_END;
}

export function sellCreel(state) {
  const earned = creelValue(state);
  state.coins += earned;
  state.lifetimeCoins += earned;
  state.creel = [];
  return earned;
}

export function nextDay(state) {
  state.day += 1;
  state.clock = DAY_START;
  state.log = [];
  state.creel = [];
  state.weather = WEATHERS[Math.floor(state.rng() * WEATHERS.length)];
  state.phase = 'aim';
  state.overlay = null;
  state.bobber = null;
  state.fight = null;
  state.landedCard = null;
  say(state, `Day ${state.day} — ${state.weather.name}. ${state.weather.blurb}`, 5);
}

export function gearPrice(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  if (level >= gear.prices.length - 1) return null;
  return gear.prices[level + 1];
}

export function buyGear(state, gearId) {
  const price = gearPrice(state, gearId);
  if (price === null || state.coins < price) return false;
  state.coins -= price;
  state.gear[gearId] += 1;
  return true;
}

export function buyBait(state, baitId, count = 5) {
  const bait = BAITS.find((b) => b.id === baitId);
  if (!bait || bait.price === 0) return false;
  const cost = bait.price * count;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.baitStock[baitId] = (state.baitStock[baitId] || 0) + count;
  return true;
}

export function baitAvailable(state, baitId) {
  if (baitId === 'worm') return true;
  return (state.baitStock[baitId] || 0) > 0;
}

export function spendBait(state) {
  const bait = currentBait(state);
  if (bait.id !== 'worm') {
    state.baitStock[bait.id] = Math.max(0, (state.baitStock[bait.id] || 0) - 1);
    if (state.baitStock[bait.id] === 0) {
      say(state, `Last ${bait.name} gone — back to worms. Shop: B.`, 3.5);
      state.baitIndex = 0;
    }
  }
}

export { speciesById };
