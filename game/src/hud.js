// hud.js — everything written on top of the lake: the day's ledger bar,
// the catch log, the tackle shop, the landed-fish card and the help page.
// Panels keep to the edges so the water stays the picture.

import {
  VIEW_W, VIEW_H, formatClock, currentSpot, currentBait, currentPhase,
  creelCapacity, creelValue, dayValue, gearPrice, speciesById,
} from './world.js';
import { BAITS, GEAR } from './species.js';
import { roundRect } from './scene.js';
import { drawFish } from './fish-art.js';

export const INK = '#f7efdc';
export const PAPER = 'rgba(24,32,30,0.88)';
export const GOLD = '#ffd98a';

export function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD;
    ctx.font = '700 24px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 22, y + 30);
    ctx.strokeStyle = 'rgba(255,217,138,0.35)';
    ctx.beginPath(); ctx.moveTo(x + 22, y + 50); ctx.lineTo(x + w - 22, y + 50); ctx.stroke();
  }
}

function chip(ctx, x, y, text, active = false) {
  ctx.font = '700 19px Georgia, serif';
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = active ? 'rgba(120,74,24,0.92)' : 'rgba(16,34,44,0.78)';
  roundRect(ctx, x, y, w, 36, 18);
  ctx.fill();
  ctx.strokeStyle = active ? GOLD : 'rgba(220,238,245,0.35)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, 36, 18);
  ctx.stroke();
  ctx.fillStyle = active ? '#ffe9b8' : INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 19);
  return w;
}

export function drawTopBar(ctx, state) {
  // Title block, top-left, out of the water.
  ctx.save();
  ctx.fillStyle = 'rgba(16,30,36,0.72)';
  roundRect(ctx, 18, 16, 392, 86, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  roundRect(ctx, 18, 16, 392, 86, 14);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '700 33px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('First Light Ledger', 38, 46);
  ctx.fillStyle = INK;
  ctx.font = '19px Georgia, serif';
  ctx.fillText(
    `Day ${state.day} · ${formatClock(state.clock)} · ${currentPhase(state).name} · ${state.weather.name}`,
    38, 80,
  );

  // The day's numbers, top-right: catch counted, creel worth, coins.
  const stats = [
    [`Catch ${state.log.length}`, 'today'],
    [`Creel ${state.creel.length}/${creelCapacity(state)}`, `${creelValue(state)}c of fish`],
    [`${state.coins} coins`, 'in pocket'],
  ];
  let x = VIEW_W - 18;
  ctx.textAlign = 'center';
  for (let i = stats.length - 1; i >= 0; i -= 1) {
    const w = 168;
    x -= w;
    ctx.fillStyle = 'rgba(16,30,36,0.78)';
    roundRect(ctx, x, 16, w - 10, 86, 14);
    ctx.fill();
    ctx.strokeStyle = i === 0 ? GOLD : 'rgba(220,238,245,0.35)';
    ctx.lineWidth = i === 0 ? 2.2 : 1.3;
    roundRect(ctx, x, 16, w - 10, 86, 14);
    ctx.stroke();
    ctx.fillStyle = i === 0 ? GOLD : INK;
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(stats[i][0], x + (w - 10) / 2, 47);
    ctx.fillStyle = 'rgba(247,239,220,0.8)';
    ctx.font = '17px Georgia, serif';
    ctx.fillText(stats[i][1], x + (w - 10) / 2, 79);
  }
  ctx.restore();
}

export function drawBottomBar(ctx, state) {
  ctx.save();
  // Spot + bait chips along the bottom edge.
  let x = 18;
  const spot = currentSpot(state);
  x += chip(ctx, x, VIEW_H - 52, `Spot ${spot.key}: ${spot.name}`, true) + 10;
  const bait = currentBait(state);
  const stock = bait.id === 'worm' ? '∞' : String(state.baitStock[bait.id] || 0);
  x += chip(ctx, x, VIEW_H - 52, `Bait ${bait.key}: ${bait.name} ×${stock}`, true) + 10;
  chip(ctx, x, VIEW_H - 52, 'L log · B shop · H help · M mute');

  // The running message, centred above the chips (not over panels).
  if (state.time < state.messageUntil && state.message
      && state.overlay !== 'shop' && state.overlay !== 'help'
      && state.phase !== 'dayEnd') {
    ctx.font = '600 23px Georgia, serif';
    const w = ctx.measureText(state.message).width + 44;
    ctx.fillStyle = 'rgba(16,30,36,0.82)';
    roundRect(ctx, (VIEW_W - w) / 2, VIEW_H - 108, w, 44, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.45)';
    roundRect(ctx, (VIEW_W - w) / 2, VIEW_H - 108, w, 44, 22);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.message, VIEW_W / 2, VIEW_H - 85);
  }
  ctx.restore();
}

export function drawPowerMeter(ctx, state) {
  if (state.phase !== 'charging') return;
  const x = 470; const y = 128; const w = 340; const h = 30;
  ctx.save();
  ctx.fillStyle = 'rgba(16,30,36,0.85)';
  roundRect(ctx, x - 14, y - 40, w + 28, h + 58, 14);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST POWER — release to throw', x + w / 2, y - 18);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 15);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7dc47d');
  grad.addColorStop(0.65, '#ffd98a');
  grad.addColorStop(1, '#e06a4a');
  ctx.fillStyle = grad;
  if (state.power > 1) {
    roundRect(ctx, x, y, (w * state.power) / 100, h, 15);
    ctx.fill();
  }
  ctx.restore();
}

export function drawTensionBar(ctx, state) {
  if (state.phase !== 'fight' || !state.fight) return;
  const fight = state.fight;
  const x = 400; const y = 152; const w = 460; const h = 34;
  ctx.save();
  ctx.fillStyle = 'rgba(16,30,36,0.88)';
  roundRect(ctx, x - 16, y - 46, w + 32, h + 96, 16);
  ctx.fill();
  ctx.strokeStyle = fight.surgeState === 'surge' ? '#e06a4a' : 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, x - 16, y - 46, w + 32, h + 96, 16);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '700 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = fight.surgeState === 'telegraph'
    ? 'IT IS ABOUT TO RUN — ease off!'
    : fight.surgeState === 'surge'
      ? 'SURGE! Let it run — release!'
      : 'HOLD to reel · release on the surge';
  ctx.fillStyle = fight.surgeState === 'calm' ? INK : '#ffb59a';
  ctx.fillText(label, x + w / 2, y - 24);
  // Tension track with slack / sweet / redline zones.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 17);
  ctx.fill();
  ctx.fillStyle = 'rgba(125,196,125,0.5)';
  ctx.fillRect(x + w * 0.18, y + 3, w * 0.55, h - 6);
  ctx.fillStyle = 'rgba(224,106,74,0.55)';
  ctx.fillRect(x + w * 0.86, y + 3, w * 0.14, h - 6);
  const t = Math.min(1, fight.tension / 100);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7dc47d');
  grad.addColorStop(0.7, '#ffd98a');
  grad.addColorStop(1, '#e04a3a');
  ctx.fillStyle = grad;
  if (t > 0.01) {
    roundRect(ctx, x, y, w * t, h, 17);
    ctx.fill();
  }
  ctx.fillStyle = '#14202a';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('LINE TENSION', x + w / 2, y + h / 2 + 1);
  // Fish stamina + distance under the bar.
  ctx.fillStyle = INK;
  ctx.font = '19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Fish strength`, x, y + h + 26);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 128, y + h + 15, 200, 15, 7);
  ctx.fill();
  ctx.fillStyle = '#8fc3ec';
  if (fight.stamina > 0.01) {
    roundRect(ctx, x + 128, y + h + 15, 200 * Math.max(0, fight.stamina), 15, 7);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.fillText(`${Math.max(0, Math.round(fight.distance))} m out`, x + 348, y + h + 26);
  ctx.restore();
}

export function drawLogPanel(ctx, state, x = 952, y = 118, w = 312) {
  const rows = state.log.slice(-7);
  const h = 118 + Math.max(1, rows.length) * 40 + 64;
  panel(ctx, x, y, w, h, `Today's Catch · ${state.log.length}`);
  ctx.save();
  ctx.textBaseline = 'middle';
  if (rows.length === 0) {
    ctx.fillStyle = 'rgba(247,239,220,0.75)';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText('Nothing yet. The lake is waiting.', x + 22, y + 86);
  }
  rows.forEach((fish, i) => {
    const ry = y + 78 + i * 40;
    const species = speciesById(fish.speciesId);
    ctx.save();
    ctx.translate(x + 52, ry);
    drawFish(ctx, species, 58, { seed: i + 2 });
    ctx.restore();
    ctx.fillStyle = fish.trophy ? GOLD : INK;
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(fish.name, x + 88, ry - 9);
    ctx.fillStyle = 'rgba(247,239,220,0.78)';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`${fish.cm} cm · ${fish.kg.toFixed(2)} kg`, x + 88, ry + 12);
    ctx.fillStyle = GOLD;
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${fish.value}c`, x + w - 20, ry);
  });
  const totalY = y + h - 34;
  ctx.strokeStyle = 'rgba(255,217,138,0.4)';
  ctx.beginPath(); ctx.moveTo(x + 22, totalY - 22); ctx.lineTo(x + w - 22, totalY - 22); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText("Day's worth", x + 22, totalY);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'right';
  ctx.fillText(`${dayValue(state)} coins`, x + w - 22, totalY);
  ctx.restore();
  return h;
}

export function drawShopPanel(ctx, state) {
  const x = 330; const y = 104; const w = 620; const h = 512;
  panel(ctx, x, y, w, h, `Tackle Shop — ${state.coins} coins`);
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(247,239,220,0.85)';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Click a row to buy · B or Esc closes', x + 22, y + 72);

  let ry = y + 96;
  ctx.fillStyle = GOLD;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('GEAR', x + 22, ry);
  ry += 10;
  state.shopRows = [];
  for (const gear of GEAR) {
    ry += 46;
    const level = state.gear[gear.id];
    const price = gearPrice(state, gear.id);
    const affordable = price !== null && state.coins >= price;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 18, ry - 22, w - 36, 44, 10);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${gear.name}: ${gear.levels[level]}`, x + 32, ry - 9);
    ctx.fillStyle = 'rgba(247,239,220,0.7)';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(gear.effect, x + 32, ry + 13);
    ctx.fillStyle = price === null ? '#9fd49f' : affordable ? GOLD : '#e08a7a';
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(price === null ? 'BEST ✓' : `Upgrade ${price}c`, x + w - 32, ry);
    state.shopRows.push({ kind: 'gear', id: gear.id, x: x + 18, y: ry - 22, w: w - 36, h: 44 });
  }
  ry += 40;
  ctx.fillStyle = GOLD;
  ctx.font = '700 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('BAIT  (packs of 5)', x + 22, ry);
  ry += 16;
  for (const bait of BAITS.slice(1)) {
    ry += 40;
    const cost = bait.price * 5;
    const affordable = state.coins >= cost;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 18, ry - 19, w - 36, 38, 10);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${bait.name}  ×${state.baitStock[bait.id] || 0} held`, x + 32, ry);
    ctx.fillStyle = affordable ? GOLD : '#e08a7a';
    ctx.textAlign = 'right';
    ctx.fillText(`Buy 5 · ${cost}c`, x + w - 32, ry);
    state.shopRows.push({ kind: 'bait', id: bait.id, x: x + 18, y: ry - 19, w: w - 36, h: 38 });
  }
  ctx.restore();
}

export function drawHelpPanel(ctx, state) {
  const x = 300; const y = 92; const w = 680; const h = 540;
  panel(ctx, x, y, w, h, 'How to fish the ledger');
  const lines = [
    ['1 · 2 · 3', 'Choose a spot — reeds, fallen pine, deep channel'],
    ['Q W E R', 'Choose bait — worm, spinner, fly, glow jig'],
    ['Mouse / ← →', 'Aim the cast along the lake'],
    ['Hold, release', 'Charge the cast, throw on release (Space works too)'],
    ['Watch bobber', 'Small dips are nibbles. A plunge + ! is the bite'],
    ['Click / Space', 'Strike on the plunge — early spooks, late loses bait'],
    ['Hold to reel', 'Keep tension in the green; tire the fish out'],
    ['Release!', 'When it surges, let it run or the line snaps'],
    ['L / B / H / M', 'Catch log · tackle shop · help · mute'],
    ['', 'Sell the creel at dusk, upgrade gear, fish a better day.'],
    ['', 'Spots, bait and hour decide what bites. Golden koi'],
    ['', 'haunt the reeds at dawn and golden hour…'],
  ];
  ctx.save();
  ctx.textBaseline = 'middle';
  lines.forEach(([key, text], i) => {
    const ry = y + 92 + i * 37;
    ctx.fillStyle = GOLD;
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(key, x + 30, ry);
    ctx.fillStyle = INK;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(text, x + 196, ry);
  });
  ctx.restore();
}

export function drawLandedCard(ctx, state) {
  if (!state.landedCard) return;
  const { fish } = state.landedCard;
  const species = speciesById(fish.speciesId);
  const x = 330; const y = 150; const w = 520; const h = 300;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = 'rgba(250,244,226,0.97)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = fish.trophy ? '#c9932c' : '#8a7a52';
  ctx.lineWidth = fish.trophy ? 4 : 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.fillStyle = '#5c4a26';
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(fish.trophy ? '★ TROPHY CATCH ★' : 'LANDED!', x + w / 2, y + 34);
  ctx.save();
  ctx.translate(x + w / 2, y + 104);
  ctx.rotate(Math.sin(state.time * 5) * 0.04);
  drawFish(ctx, species, Math.min(288, 124 + fish.cm * 2.1), {
    thrash: state.time * 6, mouthOpen: true, seed: fish.cm,
  });
  ctx.restore();
  ctx.fillStyle = '#2c2416';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText(fish.name, x + w / 2, y + 204);
  ctx.font = '24px Georgia, serif';
  ctx.fillStyle = '#5c4a26';
  ctx.fillText(
    `${fish.cm} cm · ${fish.kg.toFixed(2)} kg · ${fish.spotName} · ${fish.phaseName}`,
    x + w / 2, y + 240,
  );
  ctx.fillStyle = '#8a5f14';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(`Worth ${fish.value} coins`, x + w / 2, y + 274);
}

export function drawDayEnd(ctx, state) {
  const x = 290; const y = 92; const w = 700; const h = 544;
  panel(ctx, x, y, w, h, `Day ${state.day} Ledger — dusk on the lake`);
  ctx.save();
  ctx.textBaseline = 'middle';
  const rows = state.log.slice(-6);
  if (rows.length === 0) {
    ctx.fillStyle = INK;
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('An empty creel. Even the ledger feels sorry for you.', x + 30, y + 110);
  }
  rows.forEach((fish, i) => {
    const ry = y + 90 + i * 42;
    ctx.save();
    ctx.translate(x + 62, ry);
    drawFish(ctx, speciesById(fish.speciesId), 76, { seed: i + 4 });
    ctx.restore();
    ctx.fillStyle = fish.trophy ? GOLD : INK;
    ctx.font = '700 22px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(fish.name, x + 116, ry);
    ctx.fillStyle = 'rgba(247,239,220,0.8)';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(`${fish.cm} cm · ${fish.kg.toFixed(2)} kg · ${fish.spotName}`, x + 330, ry);
    ctx.fillStyle = GOLD;
    ctx.font = '700 22px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${fish.value}c`, x + w - 30, ry);
  });
  const ly = y + 90 + Math.max(rows.length, 1) * 42 + 8;
  ctx.strokeStyle = 'rgba(255,217,138,0.45)';
  ctx.beginPath(); ctx.moveTo(x + 30, ly); ctx.lineTo(x + w - 30, ly); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '700 25px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Catch ${state.log.length} fish · day's worth`, x + 30, ly + 34);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'right';
  ctx.fillText(`${dayValue(state)} coins`, x + w - 30, ly + 34);
  ctx.fillStyle = INK;
  ctx.font = '21px Georgia, serif';
  ctx.textAlign = 'left';
  const best = state.bestFish
    ? `Best ever: ${state.bestFish.name}, ${state.bestFish.cm} cm (${state.bestFish.value}c)`
    : 'No best fish yet.';
  ctx.fillText(best, x + 30, ly + 68);
  ctx.fillText(`Pocket: ${state.coins} coins · lifetime sales ${state.lifetimeCoins}c`, x + 30, ly + 98);
  // Buttons.
  state.dayEndButtons = [
    { id: 'sell', label: `Sell creel (+${creelValue(state)}c)`, x: x + 30, y: y + h - 76, w: 300, h: 52 },
    { id: 'next', label: 'Sleep → next dawn', x: x + w - 330, y: y + h - 76, w: 300, h: 52 },
  ];
  for (const btn of state.dayEndButtons) {
    ctx.fillStyle = 'rgba(120,74,24,0.95)';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.8;
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
    ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 23px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  }
  ctx.restore();
}

export function drawBiteAlert(ctx, state) {
  if (state.phase !== 'waiting' || !state.wait || state.wait.state !== 'bite') return;
  const b = state.bobber;
  if (!b) return;
  ctx.save();
  const pulse = 1 + Math.sin(state.time * 14) * 0.12;
  ctx.translate(b.x, b.y - 86);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e04a3a';
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff2dc';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.font = '700 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 3);
  ctx.restore();
  ctx.save();
  ctx.font = '700 34px Georgia, serif';
  const label = 'BITE!  Click or SPACE to strike!';
  const w = ctx.measureText(label).width + 52;
  ctx.fillStyle = 'rgba(120,26,18,0.92)';
  roundRect(ctx, (VIEW_W - w) / 2, 122, w, 58, 29);
  ctx.fill();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2.4;
  roundRect(ctx, (VIEW_W - w) / 2, 122, w, 58, 29);
  ctx.stroke();
  ctx.fillStyle = '#fff2dc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, VIEW_W / 2, 152);
  ctx.restore();
}
