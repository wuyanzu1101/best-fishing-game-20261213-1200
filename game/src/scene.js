// scene.js — the painted lake: sky that turns with the clock, pine ridges,
// glittering water, reeds, the fallen pine, the dock and the angler.
// Pure drawing from state; the game logic lives in main.js.

import { VIEW_W, VIEW_H, HORIZON_Y, DOCK_Y, ANGLER_X, makeRng, speciesById } from './world.js';
import { SPOTS } from './species.js';
import { drawFish } from './fish-art.js';

// Sky/water palettes keyed by hour; lerped so dawn melts into noon into dusk.
const SKY_KEYS = [
  { h: 5.5, top: '#2e4470', mid: '#c96a7d', low: '#f5b96a', water: '#274b5e', deep: '#122a38', sun: '#ffd9a0', hill: '#2c4a52', pine: '#16282e' },
  { h: 7.5, top: '#5d94c4', mid: '#a8c8e0', low: '#f7e3b8', water: '#2e6d7d', deep: '#17424e', sun: '#fff0c0', hill: '#3d6a63', pine: '#1e3a34' },
  { h: 11, top: '#4a90d9', mid: '#8fc3ec', low: '#dff0f8', water: '#2a7d94', deep: '#155263', sun: '#fff8dc', hill: '#4a7d63', pine: '#24473a' },
  { h: 15, top: '#4d8ac2', mid: '#9cc0dc', low: '#f2e0b8', water: '#2c7488', deep: '#174a5c', sun: '#ffeec0', hill: '#47755e', pine: '#213f35' },
  { h: 18, top: '#4a5a94', mid: '#e08a5a', low: '#ffc46a', water: '#33586e', deep: '#162e40', sun: '#ffb060', hill: '#3a4f52', pine: '#1a2e30' },
  { h: 20, top: '#1e2a52', mid: '#6a4a72', low: '#e08a5a', water: '#1e3a4e', deep: '#0d1f2c', sun: '#ff9a50', hill: '#24383e', pine: '#101e24' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(hour) {
  let lo = SKY_KEYS[0];
  let hi = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i += 1) {
    if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) {
      lo = SKY_KEYS[i]; hi = SKY_KEYS[i + 1]; break;
    }
  }
  const t = Math.min(1, Math.max(0, (hour - lo.h) / Math.max(0.01, hi.h - lo.h)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'water', 'deep', 'sun', 'hill', 'pine']) {
    out[k] = mix(lo[k], hi[k], t);
  }
  return out;
}

export function sunPosition(hour) {
  const t = (hour - 5.5) / 14.5;               // 0 dawn .. 1 dusk
  return {
    x: 240 + t * 820,
    y: HORIZON_Y - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 215 - 14,
    t,
  };
}

// Deterministic scenery: the same ridges and pines every frame.
const sceneryRng = makeRng(20261213);
const FAR_RIDGE = [];
for (let x = -40; x <= VIEW_W + 40; x += 46) {
  FAR_RIDGE.push({ x, y: HORIZON_Y - 58 - sceneryRng() * 74 });
}
const PINES = [];
for (let x = -20; x < VIEW_W + 20; x += 13 + sceneryRng() * 22) {
  PINES.push({ x, h: 34 + sceneryRng() * 58, w: 13 + sceneryRng() * 15 });
}
const REEDS_LEFT = [];
for (let i = 0; i < 46; i += 1) {
  REEDS_LEFT.push({ x: 330 + sceneryRng() * 130, h: 52 + sceneryRng() * 66, lean: sceneryRng() * 14 - 7, head: sceneryRng() > 0.55 });
}
const REEDS_RIGHT = [];
for (let i = 0; i < 30; i += 1) {
  REEDS_RIGHT.push({ x: 1180 + sceneryRng() * 95, h: 44 + sceneryRng() * 58, lean: sceneryRng() * 14 - 7, head: sceneryRng() > 0.6 });
}
const CLOUDS = [];
for (let i = 0; i < 7; i += 1) {
  CLOUDS.push({ x: sceneryRng() * VIEW_W, y: 36 + sceneryRng() * 120, s: 0.7 + sceneryRng() * 1.1, speed: 2 + sceneryRng() * 4 });
}

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 6);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, HORIZON_Y + 6);

  const sun = sunPosition(state.clock);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
  glow.addColorStop(0, 'rgba(255,240,200,0.85)');
  glow.addColorStop(0.25, 'rgba(255,210,140,0.35)');
  glow.addColorStop(1, 'rgba(255,210,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 20, 0, Math.PI * 2); ctx.fill();

  // Clouds drift; overcast and rain flatten them grey.
  const grey = state.weather.id === 'overcast' || state.weather.id === 'rain';
  for (const cloud of CLOUDS) {
    const x = ((cloud.x + state.time * cloud.speed) % (VIEW_W + 340)) - 170;
    ctx.fillStyle = grey ? 'rgba(110,120,132,0.75)' : 'rgba(255,252,246,0.78)';
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * cloud.s, cloud.y + dy * cloud.s, r * cloud.s * 1.5, r * cloud.s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds cross at dawn and dusk.
  ctx.strokeStyle = 'rgba(30,40,50,0.75)';
  ctx.lineWidth = 2.2;
  for (const bird of state.birds) {
    const flap = Math.sin(state.time * 9 + bird.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(bird.x - 11, bird.y + flap);
    ctx.quadraticCurveTo(bird.x - 4, bird.y - 4, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 4, bird.y - 4, bird.x + 11, bird.y + flap);
    ctx.stroke();
  }
}

function pineTree(ctx, x, baseY, h, w, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6, baseY - h * 0.22, 3.2, h * 0.22);
  for (let tier = 0; tier < 3; tier += 1) {
    const ty = baseY - h * (0.18 + tier * 0.27);
    const tw = w * (1 - tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.lineTo(x + tw / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

function drawShore(ctx, state, pal) {
  // Far ridge, hazed.
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(-40, HORIZON_Y + 4);
  for (const p of FAR_RIDGE) ctx.lineTo(p.x, p.y);
  ctx.lineTo(VIEW_W + 40, HORIZON_Y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Near shore: a dark pine band along the horizon.
  ctx.fillStyle = pal.pine;
  ctx.fillRect(0, HORIZON_Y - 16, VIEW_W, 20);
  for (const pine of PINES) pineTree(ctx, pine.x, HORIZON_Y + 2, pine.h, pine.w, pal.pine);
  // Mist lying on the water at the day's edges.
  const edge = Math.max(0, 1 - Math.abs(state.clock - 12.75) / 7.25);
  if (edge < 0.45) {
    ctx.fillStyle = `rgba(240,246,250,${0.20 * (0.45 - edge)})`;
    for (let i = 0; i < 4; i += 1) {
      const y = HORIZON_Y + 8 + i * 22;
      ctx.beginPath();
      ctx.ellipse(640 + Math.sin(state.time * 0.11 + i * 2) * 60, y, 620, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW_H);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(0.35, pal.deep);
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON_Y, VIEW_W, VIEW_H - HORIZON_Y);

  // The deep channel reads darker; the shallows let the bottom show.
  ctx.fillStyle = 'rgba(6,26,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(1085, 560, 190, 175, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,190,130,0.13)';
  ctx.beginPath();
  ctx.ellipse(520, 600, 170, 120, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sun glitter path.
  const sun = sunPosition(state.clock);
  const rng = makeRng(99);
  ctx.fillStyle = 'rgba(255,226,160,0.5)';
  for (let i = 0; i < 90; i += 1) {
    const y = HORIZON_Y + 12 + rng() * 330;
    const spread = 26 + (y - HORIZON_Y) * 0.34;
    const x = sun.x + (rng() - 0.5) * 2 * spread
      + Math.sin(state.time * 1.7 + i * 1.9) * 7;
    const w = 8 + rng() * 30 * ((y - HORIZON_Y) / 340 + 0.3);
    ctx.globalAlpha = 0.10 + rng() * 0.4;
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  ctx.globalAlpha = 1;

  // Wind lanes: short bright strokes crawling across the surface.
  const wind = state.weather.id === 'breezy' ? 2.2 : state.weather.id === 'calm' ? 0.5 : 1;
  ctx.strokeStyle = 'rgba(230,245,250,0.35)';
  ctx.lineWidth = 1.8;
  const laneRng = makeRng(7);
  for (let i = 0; i < 70; i += 1) {
    const baseY = HORIZON_Y + 26 + laneRng() * 380;
    const speed = (10 + laneRng() * 22) * wind;
    const x = ((laneRng() * VIEW_W + state.time * speed) % (VIEW_W + 120)) - 60;
    const len = 16 + laneRng() * 42;
    const wob = Math.sin(state.time * 2 + i * 2.7) * 1.6;
    ctx.globalAlpha = 0.10 + laneRng() * 0.30;
    ctx.beginPath();
    ctx.moveTo(x, baseY + wob);
    ctx.quadraticCurveTo(x + len / 2, baseY + wob - 2.4, x + len, baseY + wob);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Rain rings.
  if (state.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(220,238,248,0.55)';
    ctx.lineWidth = 1.4;
    const rainRng = makeRng(31);
    for (let i = 0; i < 60; i += 1) {
      const x = rainRng() * VIEW_W;
      const y = HORIZON_Y + 30 + rainRng() * 380;
      const ph = (state.time * 0.9 + rainRng()) % 1;
      ctx.globalAlpha = (1 - ph) * 0.6;
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + ph * 15, (3 + ph * 15) * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawFallenPine(ctx, state, pal) {
  // The drowned pine of spot 2: trunk awash, branches under the surface.
  ctx.save();
  ctx.translate(795, 452);
  ctx.rotate(0.05);
  ctx.strokeStyle = 'rgba(38,30,20,0.85)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(-118, 16); ctx.quadraticCurveTo(0, -4, 122, 10); ctx.stroke();
  ctx.lineWidth = 7;
  for (const [x, len, ang] of [[-80, 64, -0.9], [-34, 82, -1.2], [16, 74, -0.8], [62, 58, -1.1], [98, 44, -0.7]]) {
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.lineTo(x + Math.cos(ang) * len * 0.4, 4 + Math.abs(Math.sin(ang)) * len * 0.72);
    ctx.stroke();
  }
  // A few branches break the surface with needles.
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#3a2c1c';
  for (const [x, h] of [[-58, 40], [30, 52], [88, 34]]) {
    ctx.beginPath(); ctx.moveTo(x, 2); ctx.lineTo(x + 9, -h); ctx.stroke();
    pineTree(ctx, x + 11, -h + 26, 44, 30, pal.pine);
  }
  ctx.restore();
  // Foam collar where water meets wood.
  ctx.strokeStyle = 'rgba(235,248,252,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(795, 466, 138, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawReeds(ctx, state, reeds, baseY) {
  for (const reed of reeds) {
    const sway = Math.sin(state.time * 1.3 + reed.x * 0.05) * 4;
    ctx.strokeStyle = '#3d6038';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(reed.x, baseY + 26);
    ctx.quadraticCurveTo(reed.x + reed.lean * 0.4, baseY - reed.h * 0.55,
      reed.x + reed.lean + sway, baseY - reed.h);
    ctx.stroke();
    if (reed.head) {
      ctx.fillStyle = '#6d4a26';
      ctx.beginPath();
      ctx.ellipse(reed.x + reed.lean + sway, baseY - reed.h - 9, 4.4, 13, reed.lean * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLilyPads(ctx, state) {
  const pads = [[470, 560, 30], [545, 612, 38], [618, 548, 24], [505, 668, 42], [1215, 640, 34]];
  for (const [x, y, r] of pads) {
    const bob = Math.sin(state.time * 1.1 + x) * 1.6;
    ctx.fillStyle = '#3f7a4a';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, r, r * 0.36, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y + bob - r * 0.1, r * 0.42, r * 0.14, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // One lotus bloom in the shallows.
  ctx.fillStyle = '#f2b8c6';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.ellipse(552 + i * 7, 600 - Math.abs(i) * -3, 6, 12, i * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f7d774';
  ctx.beginPath(); ctx.arc(552, 602, 4.5, 0, Math.PI * 2); ctx.fill();
}

export function rodTip(state) {
  // The rod bends with charge and with fight tension.
  let bend = 0;
  if (state.phase === 'charging') bend = state.power / 100;
  if (state.phase === 'fight' && state.fight) bend = state.fight.tension / 100;
  if (state.phase === 'casting') bend = -0.35;
  return {
    x: ANGLER_X + 128 - bend * 34,
    y: DOCK_Y - 196 + bend * 52,
    bend,
    handX: ANGLER_X + 34,
    handY: DOCK_Y - 108,
  };
}

function drawDockAndAngler(ctx, state, pal) {
  // Dock planks reaching into the lake.
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(0, DOCK_Y, 356, 15);
  ctx.fillStyle = '#6f563c';
  for (let x = 4; x < 352; x += 44) ctx.fillRect(x, DOCK_Y, 40, 6);
  ctx.fillStyle = '#4a3826';
  for (const x of [36, 150, 268, 338]) ctx.fillRect(x, DOCK_Y + 12, 13, 96);
  // Reflection smudge under the dock.
  ctx.fillStyle = 'rgba(10,26,34,0.35)';
  ctx.fillRect(0, DOCK_Y + 16, 356, 44);

  // Creel basket beside the angler, fuller as the day goes on.
  const fill = state.creel.length / 8;
  ctx.fillStyle = '#a87f4a';
  ctx.beginPath();
  ctx.moveTo(96, DOCK_Y - 4);
  ctx.lineTo(104, DOCK_Y - 40);
  ctx.lineTo(152, DOCK_Y - 40);
  ctx.lineTo(160, DOCK_Y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,30,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(100 + i * 2, DOCK_Y - 12 - i * 8);
    ctx.lineTo(156 - i * 2, DOCK_Y - 12 - i * 8);
    ctx.stroke();
  }
  if (fill > 0.02) {
    const species = speciesById(state.creel[state.creel.length - 1].speciesId);
    ctx.save();
    ctx.translate(128, DOCK_Y - 44);
    ctx.rotate(-0.5 + Math.sin(state.time * 6) * 0.05);
    drawFish(ctx, species, 62, { thrash: state.time * 7, seed: 5 });
    ctx.restore();
  }
  // Lantern, lit when the light goes.
  const lit = state.clock < 7 || state.clock > 17.4;
  ctx.fillStyle = '#2c3438';
  ctx.fillRect(292, DOCK_Y - 34, 18, 30);
  ctx.fillStyle = lit ? '#ffd98a' : '#9fb4ba';
  ctx.fillRect(296, DOCK_Y - 29, 10, 19);
  if (lit) {
    const glow = ctx.createRadialGradient(301, DOCK_Y - 20, 2, 301, DOCK_Y - 20, 74);
    glow.addColorStop(0, 'rgba(255,205,120,0.5)');
    glow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(220, DOCK_Y - 96, 162, 152);
  }

  drawAngler(ctx, state, pal);
}

function drawAngler(ctx, state, pal) {
  const x = ANGLER_X;
  const feetY = DOCK_Y;
  const tip = rodTip(state);
  const lean = state.phase === 'fight' ? -7 : state.phase === 'charging' ? 4 : 0;
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#3a4450';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x - 4, feetY - 62); ctx.lineTo(x - 13, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, feetY - 62); ctx.lineTo(x + 20, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(x - 24, feetY - 8, 24, 8);
  ctx.fillRect(x + 12, feetY - 8, 26, 8);
  // Jacket torso, leaning into the fight.
  ctx.strokeStyle = '#b85c38';
  ctx.lineWidth = 27;
  ctx.beginPath();
  ctx.moveTo(x + 2, feetY - 58);
  ctx.quadraticCurveTo(x + 6 + lean, feetY - 98, x + 12 + lean, feetY - 128);
  ctx.stroke();
  // Arms to the rod handle.
  ctx.strokeStyle = '#a34f30';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 12 + lean, feetY - 122);
  ctx.quadraticCurveTo(x + 30, feetY - 112, tip.handX, tip.handY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 10 + lean, feetY - 118);
  ctx.quadraticCurveTo(x + 22, feetY - 92, tip.handX - 12, tip.handY + 16);
  ctx.stroke();
  // Head and wide-brim hat.
  ctx.fillStyle = '#e0aa7e';
  ctx.beginPath(); ctx.arc(x + 15 + lean, feetY - 146, 14.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7d6438';
  ctx.beginPath(); ctx.ellipse(x + 15 + lean, feetY - 156, 27, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 15 + lean, feetY - 162, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c4826';
  ctx.fillRect(x + 1 + lean, feetY - 160, 29, 4.5);

  // The rod itself: a tapered curve from hands to tip.
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(tip.handX - 26, tip.handY + 22);
  ctx.quadraticCurveTo(
    tip.handX + 62, tip.handY - 62 + tip.bend * 26,
    tip.x, tip.y,
  );
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.handX - 24, tip.handY + 20);
  ctx.quadraticCurveTo(tip.handX + 62, tip.handY - 64 + tip.bend * 26, tip.x, tip.y);
  ctx.stroke();
  // Reel under the handle.
  ctx.fillStyle = '#8a9299';
  ctx.beginPath(); ctx.arc(tip.handX - 4, tip.handY + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#565e63';
  ctx.beginPath(); ctx.arc(tip.handX - 4, tip.handY + 13, 3.4, 0, Math.PI * 2); ctx.fill();
}

export function drawSpotMarkers(ctx, state) {
  // Soft labelled zones on the water while choosing where to cast.
  if (state.phase !== 'aim' && state.phase !== 'charging') return;
  SPOTS.forEach((spot, i) => {
    const active = i === state.spotIndex;
    const cx = (spot.x0 + spot.x1) / 2;
    ctx.save();
    ctx.globalAlpha = active ? 0.20 : 0.09;
    ctx.fillStyle = active ? '#ffd98a' : '#cfe8f2';
    ctx.beginPath();
    ctx.ellipse(cx, 528, (spot.x1 - spot.x0) / 2, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = active ? 'rgba(255,217,138,0.9)' : 'rgba(207,232,242,0.45)';
    ctx.lineWidth = active ? 3 : 1.6;
    ctx.setLineDash([9, 8]);
    ctx.beginPath();
    ctx.ellipse(cx, 528, (spot.x1 - spot.x0) / 2, 82, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Label pill.
    ctx.font = '700 19px Georgia, serif';
    const label = `${spot.key} · ${spot.name}`;
    const w = ctx.measureText(label).width + 30;
    ctx.fillStyle = active ? 'rgba(58,38,16,0.88)' : 'rgba(16,34,44,0.72)';
    roundRect(ctx, cx - w / 2, 636, w, 34, 17);
    ctx.fill();
    ctx.fillStyle = active ? '#ffe9b8' : '#dceef5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, 654);
    ctx.restore();
  });
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawScene(ctx, state) {
  const pal = paletteAt(state.clock);
  drawSky(ctx, state, pal);
  drawShore(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawFallenPine(ctx, state, pal);
  drawLilyPads(ctx, state);
  // Ambient fish shadows cruising under the surface.
  for (const fish of state.ambientFish) {
    ctx.save();
    ctx.translate(fish.x, fish.y + Math.sin(state.time * 1.4 + fish.wobble) * 4);
    drawFish(ctx, speciesById(fish.species), fish.size, {
      flip: fish.dir < 0, silhouette: true, thrash: state.time * 3 + fish.wobble,
    });
    ctx.restore();
  }
  drawReeds(ctx, state, REEDS_LEFT, 512);
  drawReeds(ctx, state, REEDS_RIGHT, 540);
  drawDockAndAngler(ctx, state, pal);
  return pal;
}
