// shots.js — staged-but-real states for the entry screenshots.
// Each mode drives the same state the game itself produces mid-play:
// a fight in progress, a bite plunging, a landed card, the dusk ledger.

import { say } from './world.js';

function ledgerFish() {
  return [
    { speciesId: 'perch', name: 'Yellow Perch', cm: 29, kg: 0.31, value: 11, fight: 0.5, spotName: 'Reed Shallows', phaseName: 'Dawn', trophy: false },
    { speciesId: 'rainbow', name: 'Rainbow Trout', cm: 41, kg: 0.74, value: 21, fight: 0.8, spotName: 'Fallen Pine', phaseName: 'Morning', trophy: false },
    { speciesId: 'bass', name: 'Largemouth Bass', cm: 47, kg: 1.62, value: 27, fight: 0.95, spotName: 'Fallen Pine', phaseName: 'Morning', trophy: true },
    { speciesId: 'crappie', name: 'Black Crappie', cm: 33, kg: 0.42, value: 13, fight: 0.55, spotName: 'Fallen Pine', phaseName: 'Midday', trophy: false },
    { speciesId: 'bluegill', name: 'Bluegill', cm: 22, kg: 0.18, value: 6, fight: 0.35, spotName: 'Reed Shallows', phaseName: 'Midday', trophy: false },
    { speciesId: 'walleye', name: 'Walleye', cm: 52, kg: 1.38, value: 31, fight: 0.9, spotName: 'Deep Channel', phaseName: 'Golden Hour', trophy: true },
    { speciesId: 'perch', name: 'Yellow Perch', cm: 26, kg: 0.24, value: 9, fight: 0.48, spotName: 'Reed Shallows', phaseName: 'Golden Hour', trophy: false },
  ];
}

function seedDay(state, count) {
  const fish = ledgerFish().slice(0, count);
  state.log = fish;
  state.creel = fish.slice();
  state.totalCaught = count;
  state.bestFish = fish.reduce((a, b) => (b.value > a.value ? b : a), fish[0]);
  state.gear = { rod: 1, reel: 1, line: 1, creel: 1 };
  state.baitStock = { spinner: 6, fly: 4, jig: 3 };
}

function addSplash(state, x, y, count, spread) {
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI / 2 + (state.rng() - 0.5) * 1.8;
    const v = (80 + state.rng() * 240) * spread;
    state.particles.push({
      x: x + (state.rng() - 0.5) * 90, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.9, age: state.rng() * 0.35, size: 2.4 + state.rng() * 4,
    });
  }
  state.ripples.push({ x, y: y + 6, age: 0.25, life: 1.6, maxR: 88 });
  state.ripples.push({ x, y: y + 6, age: 0.6, life: 1.6, maxR: 120 });
}

export function applyShot(state, mode) {
  state.time = 40;
  if (mode === 'cover') {
    // Golden hour, a big pike on a taut line, log open: the whole game.
    seedDay(state, 7);
    state.day = 3;
    state.clock = 16.9;
    state.coins = 86;
    state.spotIndex = 1;
    state.baitIndex = 1;
    state.overlay = 'log';
    state.phase = 'fight';
    state.bobber = { x: 700, y: 462, tx: 700, ty: 462, landed: true, dip: 0, dipVel: 0 };
    state.fight = {
      fish: { speciesId: 'pike', name: 'Northern Pike', cm: 84, kg: 4.6, value: 44, fight: 1.15, spotName: 'Fallen Pine', phaseName: 'Golden Hour', trophy: true },
      x: 668, y: 462, distance: 17, startDistance: 26,
      tension: 72, stamina: 0.46, surgeState: 'calm', surgeTimer: 2,
      redlineTime: 0, slackTime: 0, thrash: 2.4, clickTimer: 0,
    };
    addSplash(state, 668, 478, 46, 1.15);
    say(state, 'A pike! Hold to reel — release when it surges.', 30);
  } else if (mode === 'bite') {
    seedDay(state, 3);
    state.day = 2;
    state.clock = 6.35;
    state.coins = 41;
    state.spotIndex = 0;
    state.baitIndex = 2;
    state.phase = 'waiting';
    state.bobber = { x: 560, y: 492, tx: 560, ty: 462, landed: true, dip: 0, dipVel: 120 };
    state.wait = { state: 'bite', elapsed: 4, biteAt: 4, nextNibble: 9, nibbles: 2, biteWindow: 1.05, biteLeft: 0.8 };
    addSplash(state, 560, 464, 34, 0.95);
    say(state, 'The bobber plunges — that is no nibble!', 30);
  } else if (mode === 'catch') {
    seedDay(state, 6);
    state.day = 3;
    state.clock = 9.2;
    state.coins = 63;
    state.spotIndex = 2;
    state.baitIndex = 3;
    state.overlay = 'log';
    state.phase = 'landed';
    const fish = { speciesId: 'catfish', name: 'Channel Catfish', cm: 71, kg: 3.9, value: 38, fight: 1.2, spotName: 'Deep Channel', phaseName: 'Morning', trophy: true };
    state.log.push(fish);
    state.creel.push(fish);
    state.landedCard = { fish, kept: 'kept', until: state.time + 600 };
    addSplash(state, 340, 482, 30, 0.9);
    say(state, 'Landed! Written in the ledger.', 30);
  } else if (mode === 'ledger') {
    seedDay(state, 7);
    state.day = 3;
    state.clock = 19.35;
    state.coins = 112;
    state.spotIndex = 1;
    state.baitIndex = 1;
    state.phase = 'dayEnd';
    say(state, 'Dusk. Sell the creel, upgrade the tackle, sleep.', 30);
  }
}
