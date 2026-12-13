// main.js — First Light Ledger: cast, read the bobber, strike, fight the
// tension, land the fish, write it in the ledger, sell at dusk, upgrade.
// The loop and the state machine; drawing lives in scene/hud/fish-art.

import {
  VIEW_W, VIEW_H, HORIZON_Y, DOCK_Y, ANGLER_X, CAST_MINUTES,
  newGame, currentSpot, currentBait, spotAtX, say, rollCatch, recordCatch,
  advanceClock, sellCreel, nextDay, buyGear, buyBait, baitAvailable, spendBait,
  speciesById,
} from './world.js';
import { SPOTS, BAITS, ROD_REACH, REEL_SPEED, LINE_GRACE } from './species.js';
import { drawScene, drawSpotMarkers, rodTip } from './scene.js';
import {
  drawTopBar, drawBottomBar, drawPowerMeter, drawTensionBar, drawLogPanel,
  drawShopPanel, drawHelpPanel, drawLandedCard, drawDayEnd, drawBiteAlert,
} from './hud.js';
import { drawFish } from './fish-art.js';
import { sfx, ensureAudio, setMuted, isMuted, startAmbience, birdChirp } from './audio.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const state = newGame(seed);
state.shotMode = params.get('shot');
if (state.shotMode) applyShot(state, state.shotMode);
window.__game = state;

const input = { held: false, mouseX: 790, mouseY: 460 };
attachInput(canvas, input, {
  onPress: () => pressAction(),
  onRelease: () => releaseAction(),
  onKey: (key) => handleKey(key),
  onClick: (x, y) => handleClick(x, y),
});

function splash(x, y, count, power = 1) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (state.rng() - 0.5) * 1.7;
    const speed = (90 + state.rng() * 230) * power;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + state.rng() * 0.5,
      age: 0,
      size: 2 + state.rng() * 4.2,
    });
  }
  state.ripples.push({ x, y, age: 0, life: 1.5, maxR: 46 * power + 20 });
}

function predictedLanding() {
  const reach = ROD_REACH[state.gear.rod];
  const maxX = ANGLER_X + 150 + reach * 830;
  const aimFrac = Math.min(1, Math.max(0.12, (state.aimX - 360) / 870));
  const powerFrac = state.phase === 'charging' ? state.power / 100 : 0.72;
  return Math.min(maxX, 360 + aimFrac * powerFrac * 880);
}

function startCharge() {
  if (state.phase !== 'aim' || state.overlay) return;
  ensureAudio(); startAmbience();
  state.phase = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  if (state.phase !== 'charging') return;
  const tip = rodTip(state);
  const targetX = predictedLanding();
  const targetY = 428 + state.rng() * 92;
  const flight = 0.85 + (targetX - tip.x) / 1400;
  state.bobber = {
    x: tip.x, y: tip.y,
    sx: tip.x, sy: tip.y, tx: targetX, ty: targetY,
    t: 0, flight, landed: false, dip: 0, dipVel: 0,
  };
  state.phase = 'casting';
  state.spotIndex = spotAtX(targetX);
  sfx.cast();
  spendBait(state);
  const dayOver = advanceClock(state, CAST_MINUTES);
  state.pendingDayEnd = dayOver;
}

function scheduleWait() {
  const baitBoost = currentBait(state).id === 'worm' ? 1 : 0.78;
  const biteAt = (2.6 + state.rng() * 4.6) * baitBoost / state.weather.bite;
  state.wait = {
    state: 'waiting',
    elapsed: 0,
    biteAt,
    nextNibble: 0.7 + state.rng() * 1.4,
    nibbles: 0,
    biteWindow: 1.05,
  };
  state.phase = 'waiting';
  say(state, 'Bobber settled. Small dips are nibbles — wait for the plunge.', 3.4);
}

function pressAction() {
  ensureAudio(); startAmbience();
  if (state.overlay) return;
  if (state.phase === 'aim') startCharge();
  else if (state.phase === 'waiting') strike();
  else if (state.phase === 'landed') dismissCard();
  else if (state.phase === 'fight') input.held = true;
}

function releaseAction() {
  input.held = false;
  if (state.phase === 'charging') releaseCast();
}

function strike() {
  const wait = state.wait;
  if (!wait) return;
  if (wait.state === 'bite') {
    hookFish();
  } else if (wait.nibbles > 0 && state.rng() < 0.75) {
    sfx.escape();
    splash(state.bobber.x, state.bobber.y, 16, 0.7);
    say(state, 'Too eager — you struck at a nibble and spooked it.', 3.4);
    endCast();
  } else {
    say(state, 'Nothing there yet. Read the bobber…', 2.2);
    state.bobber.dipVel -= 60;
  }
}

function hookFish() {
  const fish = rollCatch(state, state.bobber.x);
  const startDistance = 14 + (state.bobber.x - 340) / 26;
  state.fight = {
    fish,
    x: state.bobber.x,
    y: state.bobber.y + 26,
    distance: startDistance,
    startDistance,
    tension: 42,
    stamina: 1,
    surgeState: 'calm',
    surgeTimer: 1.6 + state.rng() * 1.8,
    redlineTime: 0,
    slackTime: 0,
    thrash: state.rng() * 10,
    clickTimer: 0,
  };
  state.phase = 'fight';
  state.wait = null;
  sfx.hook();
  sfx.splash(true);
  splash(state.bobber.x, state.bobber.y, 42, 1.25);
  say(state, `Hooked! Something ${fish.fight > 1 ? 'heavy' : 'lively'} — hold to reel, ease on surges.`, 3.6);
}

function endCast() {
  state.bobber = null;
  state.wait = null;
  state.fight = null;
  if (state.pendingDayEnd) {
    state.pendingDayEnd = false;
    state.phase = 'dayEnd';
    sfx.dayEnd();
    say(state, 'Dusk. Time to settle the ledger.', 4);
  } else {
    state.phase = 'aim';
  }
}

function landFish() {
  const fight = state.fight;
  const fish = fight.fish;
  const kept = recordCatch(state, fish);
  state.landedCard = { fish, kept, until: state.time + 4.2 };
  state.phase = 'landed';
  state.fight = null;
  state.bobber = null;
  sfx.landed();
  splash(330, DOCK_Y - 6, 34, 1);
  if (kept === 'released') {
    say(state, 'Creel full — admired, logged, and released. Upgrade it in the shop (B).', 4);
  }
}

function loseFish(reason) {
  const fight = state.fight;
  if (fight) splash(fight.x, Math.min(fight.y, 560), 30, 1);
  if (reason === 'snap') { sfx.snap(); say(state, 'The line snapped! Release during surges — or buy stronger line.', 4); }
  if (reason === 'slack') { sfx.escape(); say(state, 'Too much slack — it shook the hook free.', 4); }
  if (reason === 'stolen') { sfx.escape(); say(state, 'Too slow — it took the bait and left.', 3.6); }
  endCast();
}

function dismissCard() {
  state.landedCard = null;
  endCast();
}

function handleKey(key) {
  ensureAudio(); startAmbience();
  if (key === 'm') { say(state, setMuted(!isMuted()) ? 'Sound off.' : 'Sound on.', 1.6); return; }
  if (key === 'escape') { state.overlay = null; return; }
  if (key === 'l') { state.overlay = state.overlay === 'log' ? null : 'log'; sfx.ui(); return; }
  if (key === 'b') { state.overlay = state.overlay === 'shop' ? null : 'shop'; sfx.ui(); return; }
  if (key === 'h') { state.overlay = state.overlay === 'help' ? null : 'help'; sfx.ui(); return; }
  if (state.overlay) return;
  const spotIdx = SPOTS.findIndex((s) => s.key === key);
  if (spotIdx >= 0 && (state.phase === 'aim' || state.phase === 'charging')) {
    state.spotIndex = spotIdx;
    state.aimX = (SPOTS[spotIdx].x0 + SPOTS[spotIdx].x1) / 2;
    say(state, `${SPOTS[spotIdx].name} — ${SPOTS[spotIdx].blurb}`, 3.4);
    sfx.ui();
    return;
  }
  const baitIdx = BAITS.findIndex((b) => b.key.toLowerCase() === key);
  if (baitIdx >= 0 && state.phase === 'aim') {
    const bait = BAITS[baitIdx];
    if (!baitAvailable(state, bait.id)) {
      say(state, `No ${bait.name} left — buy more in the shop (B).`, 3);
      sfx.denied();
      return;
    }
    state.baitIndex = baitIdx;
    say(state, `${bait.name} — ${bait.blurb}`, 3.4);
    sfx.ui();
    return;
  }
  if (key === 'arrowleft') state.aimX = Math.max(380, state.aimX - 34);
  if (key === 'arrowright') state.aimX = Math.min(1240, state.aimX + 34);
  if (key === ' ' && state.phase === 'dayEnd') {
    // Space at dusk: sell, then sleep.
    if (state.creel.length) { const earned = sellCreel(state); sfx.coin(); say(state, `Sold for ${earned} coins.`, 3); }
    else nextDay(state);
  }
}

function handleClick(x, y) {
  ensureAudio(); startAmbience();
  if (state.overlay === 'shop' && state.shopRows) {
    for (const row of state.shopRows) {
      if (x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h) {
        const ok = row.kind === 'gear' ? buyGear(state, row.id) : buyBait(state, row.id);
        if (ok) { sfx.buy(); say(state, 'Bought. The lake had better watch out.', 2.6); }
        else { sfx.denied(); say(state, 'Not enough coins for that yet.', 2.6); }
        return;
      }
    }
    return;
  }
  if (state.phase === 'dayEnd' && state.dayEndButtons) {
    for (const btn of state.dayEndButtons) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        if (btn.id === 'sell') {
          if (state.creel.length) {
            const earned = sellCreel(state);
            sfx.coin();
            say(state, `Creel sold for ${earned} coins. Pocket: ${state.coins}c.`, 3.6);
          } else say(state, 'Creel is empty — nothing to sell.', 2.6);
        } else {
          nextDay(state);
        }
        return;
      }
    }
  }
}

function updateFight(dt) {
  const fight = state.fight;
  const fish = fight.fish;
  fight.thrash += dt * (4 + fish.fight * 5);
  fight.surgeTimer -= dt;

  // Surge cycle: calm -> telegraph (fish turns, line sings) -> surge -> calm.
  if (fight.surgeState === 'calm' && fight.surgeTimer <= 0) {
    fight.surgeState = 'telegraph';
    fight.surgeTimer = 0.65;
    sfx.dragScream();
  } else if (fight.surgeState === 'telegraph' && fight.surgeTimer <= 0) {
    fight.surgeState = 'surge';
    fight.surgeTimer = 0.9 + state.rng() * 0.7;
    splash(fight.x, Math.max(HORIZON_Y + 40, fight.y - 18), 20, 0.9);
    sfx.splash(false);
  } else if (fight.surgeState === 'surge' && fight.surgeTimer <= 0) {
    fight.surgeState = 'calm';
    fight.surgeTimer = (1.7 + state.rng() * 2.1) / Math.max(0.4, fish.fight);
  }

  const reeling = input.held;
  const reelPower = REEL_SPEED[state.gear.reel];
  if (reeling) {
    const gain = (fight.surgeState === 'surge' ? 3.2 : 7.5) * reelPower;
    fight.distance -= gain * dt * (1.15 - fish.fight * 0.35);
    fight.tension += (fight.surgeState === 'surge' ? 46 : 19) * fish.fight * dt / reelPower;
    fight.stamina -= dt * (fight.surgeState === 'surge' ? 0.045 : 0.11) * (2 - fish.fight);
    fight.clickTimer -= dt;
    if (fight.clickTimer <= 0) { sfx.reelClick(); fight.clickTimer = 0.09; }
  } else {
    fight.tension -= 34 * dt;
    if (fight.surgeState === 'surge') {
      fight.distance += 6.5 * fish.fight * dt;   // let it run
      fight.stamina -= dt * 0.05;
    } else {
      fight.distance += 0.7 * dt;                  // drifts, shakes at slack
    }
  }
  fight.tension = Math.max(0, Math.min(112, fight.tension));
  fight.stamina = Math.max(0, fight.stamina);
  fight.distance = Math.min(fight.startDistance + 9, fight.distance);

  // A tired fish comes easier and surges weaker.
  if (fight.stamina < 0.35 && fight.surgeState === 'surge') {
    fight.tension -= 16 * dt;
  }

  if (fight.tension > 94) {
    fight.redlineTime += dt;
    if (fight.redlineTime > LINE_GRACE[state.gear.line]) { loseFish('snap'); return; }
  } else {
    fight.redlineTime = Math.max(0, fight.redlineTime - dt * 2);
  }
  if (fight.tension < 14) {
    fight.slackTime += dt;
    if (fight.slackTime > 2.6) { loseFish('slack'); return; }
  } else {
    fight.slackTime = 0;
  }

  // Position: distance maps back toward the dock, fish rises as it tires.
  const frac = Math.max(0, fight.distance / fight.startDistance);
  fight.x = 352 + frac * (state.bobber ? state.bobber.x - 352 : 460);
  const surfaceY = 452 + Math.sin(state.time * 2.2) * 7;
  fight.y = surfaceY + frac * 46 - (1 - fight.stamina) * 30
    + Math.sin(fight.thrash * 0.7) * 9;
  if (state.rng() < dt * 2.4) splash(fight.x + (state.rng() - 0.5) * 70, surfaceY, 7, 0.55);

  if (fight.distance <= 0.4) landFish();
}

function update(dt) {
  state.time += dt;
  if (state.paused) return;
  // Screenshot staging holds its pose: animation runs, logic waits.
  const staged = Boolean(state.shotMode);

  // Ambient life.
  for (const fish of state.ambientFish) {
    fish.x += fish.dir * fish.speed * dt;
    if (fish.x < 370) { fish.dir = 1; }
    if (fish.x > 1245) { fish.dir = -1; }
  }
  if (state.time > state.nextBirdAt) {
    state.nextBirdAt = state.time + 7 + state.rng() * 11;
    if (state.clock < 8.5 || state.clock > 16.5) {
      state.birds.push({ x: -30, y: 70 + state.rng() * 110, phase: state.rng() * 6 });
      birdChirp();
    }
  }
  for (const bird of state.birds) bird.x += 62 * dt;
  state.birds = state.birds.filter((b) => b.x < VIEW_W + 40);

  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 640 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  if (staged) return;

  if (state.phase === 'aim') {
    state.aimX = Math.min(1240, Math.max(380, input.mouseX));
    state.spotIndex = spotAtX(state.aimX);
  }
  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 105;
    if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  }
  if (state.phase === 'casting' && state.bobber) {
    const b = state.bobber;
    b.t += dt / b.flight;
    const t = Math.min(1, b.t);
    b.x = b.sx + (b.tx - b.sx) * t;
    b.y = b.sy + (b.ty - b.sy) * t - Math.sin(t * Math.PI) * 150;
    if (b.t >= 1) {
      b.landed = true;
      b.y = b.ty;
      sfx.plip();
      splash(b.x, b.y, 18, 0.8);
      scheduleWait();
    }
  }
  if (state.phase === 'waiting' && state.wait && state.bobber) {
    const wait = state.wait;
    const b = state.bobber;
    wait.elapsed += dt;
    // Bobber physics: spring back to the surface line.
    const surface = b.ty + Math.sin(state.time * 2.1 + b.x) * 2.6;
    b.dipVel += ((surface - b.y) * 26 - b.dipVel * 5.2) * dt;
    b.y += b.dipVel * dt;
    if (wait.state === 'waiting') {
      if (wait.elapsed >= wait.nextNibble && wait.elapsed < wait.biteAt - 0.5) {
        wait.nibbles += 1;
        wait.nextNibble = wait.elapsed + 0.8 + state.rng() * 1.6;
        b.dipVel += 46 + state.rng() * 30;
        state.ripples.push({ x: b.x, y: b.ty, age: 0, life: 1.1, maxR: 34 });
        sfx.nibble();
        if (wait.nibbles === 1) say(state, 'A nibble… something is tasting it. Wait for the plunge.', 2.6);
      }
      if (wait.elapsed >= wait.biteAt) {
        wait.state = 'bite';
        wait.biteLeft = wait.biteWindow;
        b.dipVel += 330;
        sfx.bite();
        splash(b.x, b.ty, 30, 1);
      }
    } else if (wait.state === 'bite') {
      wait.biteLeft -= dt;
      b.dipVel += 260 * dt; // dragged under
      if (wait.biteLeft <= 0) loseFish('stolen');
    }
  }
  if (state.phase === 'fight' && state.fight) updateFight(dt);
  if (state.phase === 'landed' && state.landedCard && state.time > state.landedCard.until) {
    dismissCard();
  }
}

function drawLine(ctx2) {
  const tip = rodTip(state);
  let end = null;
  let taut = 0.25;
  if (state.bobber && state.phase !== 'fight') {
    end = { x: state.bobber.x, y: state.bobber.y - 4 };
    taut = state.phase === 'casting' ? 0.55 : 0.18;
  } else if (state.phase === 'fight' && state.fight) {
    end = { x: state.fight.x + 30, y: state.fight.y - 8 };
    taut = 0.35 + (state.fight.tension / 100) * 0.65;
  } else if (state.phase === 'aim' || state.phase === 'charging') {
    end = { x: tip.x + 16, y: tip.y + 44 + Math.sin(state.time * 2) * 3 };
    taut = 0.05;
  }
  if (!end) return;
  const sag = (1 - taut) * 90;
  ctx2.save();
  ctx2.strokeStyle = taut > 0.8 ? 'rgba(255,244,214,0.98)' : 'rgba(240,248,252,0.85)';
  ctx2.lineWidth = taut > 0.8 ? 2.6 : 1.8;
  ctx2.beginPath();
  ctx2.moveTo(tip.x, tip.y);
  ctx2.quadraticCurveTo(
    (tip.x + end.x) / 2,
    (tip.y + end.y) / 2 + sag,
    end.x, end.y,
  );
  ctx2.stroke();
  ctx2.restore();
}

function drawBobber(ctx2) {
  const b = state.bobber;
  if (!b || state.phase === 'fight') return;
  ctx2.save();
  ctx2.translate(b.x, b.y);
  ctx2.rotate(Math.sin(state.time * 2.4) * 0.14);
  ctx2.fillStyle = '#e8e2d2';
  ctx2.beginPath(); ctx2.arc(0, 0, 10, 0, Math.PI * 2); ctx2.fill();
  ctx2.fillStyle = '#d63c2e';
  ctx2.beginPath(); ctx2.arc(0, -2, 10, Math.PI, Math.PI * 2); ctx2.fill();
  ctx2.fillRect(-10, -3.4, 20, 3.4);
  ctx2.strokeStyle = 'rgba(30,30,30,0.6)';
  ctx2.lineWidth = 1.4;
  ctx2.beginPath(); ctx2.arc(0, 0, 10, 0, Math.PI * 2); ctx2.stroke();
  ctx2.strokeStyle = '#3a3a3a';
  ctx2.lineWidth = 2.4;
  ctx2.beginPath(); ctx2.moveTo(0, -9); ctx2.lineTo(0, -20); ctx2.stroke();
  ctx2.fillStyle = '#ffd94a';
  ctx2.beginPath(); ctx2.arc(0, -22, 4, 0, Math.PI * 2); ctx2.fill();
  ctx2.restore();
  // The bait glints under the surface while waiting.
  if (state.phase === 'waiting') {
    const bait = currentBait(state);
    ctx2.save();
    ctx2.globalAlpha = 0.75;
    ctx2.fillStyle = bait.id === 'jig' ? '#b8f28a' : bait.id === 'spinner' ? '#ffd94a' : '#c98a6a';
    ctx2.beginPath();
    ctx2.ellipse(b.x + Math.sin(state.time * 1.8) * 5, b.ty + 44, 7, 4, 0.5, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
  }
}

function drawFightFish(ctx2) {
  if (state.phase !== 'fight' || !state.fight) return;
  const fight = state.fight;
  const species = speciesById(fight.fish.speciesId);
  const lengthPx = Math.min(300, 120 + fight.fish.cm * 2.1);
  ctx2.save();
  // Shadow under the fish, then the fish breaking the surface.
  ctx2.fillStyle = 'rgba(6,24,34,0.4)';
  ctx2.beginPath();
  ctx2.ellipse(fight.x, fight.y + 42, lengthPx * 0.52, 17, 0, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.translate(fight.x, fight.y);
  ctx2.rotate(Math.sin(fight.thrash * 0.9) * 0.20 - 0.06);
  drawFish(ctx2, species, lengthPx, {
    flip: true,
    thrash: fight.thrash,
    mouthOpen: true,
    seed: fight.fish.cm,
  });
  ctx2.restore();
  if (fight.surgeState === 'telegraph') {
    ctx2.save();
    ctx2.fillStyle = '#ffb59a';
    ctx2.font = '700 30px Georgia, serif';
    ctx2.textAlign = 'center';
    ctx2.fillText('— it turns… —', fight.x, fight.y - 92);
    ctx2.restore();
  }
}

function drawAimMarker(ctx2) {
  if (state.phase !== 'aim' && state.phase !== 'charging') return;
  const x = predictedLanding();
  const y = 470;
  const pulse = 1 + Math.sin(state.time * 4) * 0.08;
  ctx2.save();
  ctx2.strokeStyle = 'rgba(255,217,138,0.95)';
  ctx2.lineWidth = 3;
  ctx2.setLineDash([8, 7]);
  ctx2.beginPath();
  ctx2.ellipse(x, y, 54 * pulse, 17 * pulse, 0, 0, Math.PI * 2);
  ctx2.stroke();
  ctx2.setLineDash([]);
  ctx2.fillStyle = 'rgba(255,217,138,0.95)';
  ctx2.beginPath(); ctx2.arc(x, y, 4.5, 0, Math.PI * 2); ctx2.fill();
  ctx2.font = '700 18px Georgia, serif';
  ctx2.textAlign = 'center';
  ctx2.fillText(state.phase === 'charging' ? 'release!' : 'cast here', x, y - 30);
  ctx2.restore();
}

function drawParticles(ctx2) {
  ctx2.save();
  for (const r of state.ripples) {
    const t = r.age / r.life;
    ctx2.strokeStyle = `rgba(235,248,252,${(1 - t) * 0.65})`;
    ctx2.lineWidth = 2.2;
    ctx2.beginPath();
    ctx2.ellipse(r.x, r.y, 6 + t * r.maxR, (6 + t * r.maxR) * 0.30, 0, 0, Math.PI * 2);
    ctx2.stroke();
  }
  ctx2.fillStyle = 'rgba(240,250,255,0.92)';
  for (const p of state.particles) {
    ctx2.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx2.beginPath();
    ctx2.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx2.fill();
  }
  ctx2.restore();
}

function render() {
  drawScene(ctx, state);
  drawSpotMarkers(ctx, state);
  drawAimMarker(ctx);
  drawFightFish(ctx);
  drawLine(ctx);
  drawBobber(ctx);
  drawParticles(ctx);
  drawTopBar(ctx, state);
  drawPowerMeter(ctx, state);
  drawTensionBar(ctx, state);
  drawBiteAlert(ctx, state);
  if (state.phase === 'landed') drawLandedCard(ctx, state);
  if (state.phase === 'dayEnd') drawDayEnd(ctx, state);
  if (state.overlay === 'log') drawLogPanel(ctx, state);
  if (state.overlay === 'shop') drawShopPanel(ctx, state);
  if (state.overlay === 'help') drawHelpPanel(ctx, state);
  drawBottomBar(ctx, state);
}

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  frames += 1;
  if (frames === 12) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
