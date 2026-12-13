// fish-art.js — every species drawn from its own proportions and markings:
// perch stripes, a pike's duckbill jaw, catfish whiskers, koi gold.
// drawFish(ctx, species, lengthPx, opts) draws facing right, centred on 0,0.

const PROPORTIONS = {
  deep: { depth: 0.52, tail: 0.24, head: 0.30 },
  sleek: { depth: 0.30, tail: 0.26, head: 0.26 },
  long: { depth: 0.20, tail: 0.20, head: 0.34 },
  heavy: { depth: 0.38, tail: 0.24, head: 0.28 },
};

function bodyPath(ctx, L, D, shape) {
  const nose = L / 2;
  const tailBase = -L / 2 + L * 0.16;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  if (shape === 'long') {
    // Pike: a long low snout, back nearly straight to the tail.
    ctx.quadraticCurveTo(nose - L * 0.10, -D * 0.34, nose - L * 0.30, -D * 0.46);
    ctx.quadraticCurveTo(0, -D * 0.58, tailBase, -D * 0.30);
    ctx.lineTo(tailBase, D * 0.30);
    ctx.quadraticCurveTo(0, D * 0.55, nose - L * 0.28, D * 0.40);
    ctx.quadraticCurveTo(nose - L * 0.08, D * 0.30, nose, 0);
  } else {
    ctx.bezierCurveTo(nose - L * 0.18, -D * 0.72, L * 0.05, -D * 0.62, tailBase, -D * 0.22);
    ctx.lineTo(tailBase, D * 0.22);
    ctx.bezierCurveTo(L * 0.05, D * 0.66, nose - L * 0.16, D * 0.66, nose, 0);
  }
  ctx.closePath();
}

function drawTail(ctx, L, D, species, thrash) {
  const x = -L / 2 + L * 0.19;
  const sway = Math.sin(thrash) * D * 0.22;
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(x, -D * 0.20);
  ctx.quadraticCurveTo(x - L * 0.13, -D * 0.52 + sway, x - L * 0.20, -D * 0.80 + sway);
  ctx.quadraticCurveTo(x - L * 0.07, sway * 0.6, x - L * 0.20, D * 0.80 + sway);
  ctx.quadraticCurveTo(x - L * 0.13, D * 0.52 + sway, x, D * 0.20);
  ctx.closePath();
  ctx.fill();
}

function drawFins(ctx, L, D, species, thrash) {
  ctx.fillStyle = species.fin;
  // Dorsal fin — tall and spiny on panfish, set far back on a pike.
  const back = species.shape === 'long' ? -L * 0.22 : L * 0.02;
  const tall = species.shape === 'deep' ? D * 0.42 : D * 0.30;
  ctx.beginPath();
  ctx.moveTo(back + L * 0.16, -D * 0.42);
  ctx.quadraticCurveTo(back, -D * 0.42 - tall, back - L * 0.18, -D * 0.34);
  ctx.quadraticCurveTo(back - L * 0.02, -D * 0.30, back + L * 0.16, -D * 0.42);
  ctx.fill();
  // Anal fin mirrors it below.
  ctx.beginPath();
  ctx.moveTo(back + L * 0.12, D * 0.42);
  ctx.quadraticCurveTo(back - L * 0.02, D * 0.42 + tall * 0.7, back - L * 0.16, D * 0.32);
  ctx.quadraticCurveTo(back, D * 0.28, back + L * 0.12, D * 0.42);
  ctx.fill();
  // Pectoral fin, fluttering with the thrash.
  const flutter = Math.sin(thrash * 1.7) * 0.35;
  ctx.save();
  ctx.translate(L * 0.20, D * 0.16);
  ctx.rotate(0.7 + flutter);
  ctx.beginPath();
  ctx.ellipse(-L * 0.05, 0, L * 0.085, D * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintPattern(ctx, L, D, species, seed) {
  ctx.save();
  bodyPath(ctx, L, D, species.shape);
  ctx.clip();
  // Belly light from below.
  const grad = ctx.createLinearGradient(0, -D / 2, 0, D / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.22)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0)');
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.fillRect(-L / 2, -D / 2, L, D);

  let s = seed * 7919 + 13;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

  if (species.pattern === 'stripes' || species.pattern === 'bars') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha = species.pattern === 'stripes' ? 0.75 : 0.45;
    const n = species.pattern === 'stripes' ? 6 : 5;
    for (let i = 0; i < n; i += 1) {
      const x = L * 0.24 - i * L * 0.11;
      ctx.beginPath();
      ctx.moveTo(x, -D * 0.55);
      ctx.quadraticCurveTo(x - L * 0.035, 0, x - L * 0.01, D * 0.55);
      ctx.lineTo(x - L * 0.055, D * 0.55);
      ctx.quadraticCurveTo(x - L * 0.08, 0, x - L * 0.05, -D * 0.55);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'spots') {
    // Trout carry a rose band; pike carry pale bean spots on green.
    if (species.id === 'rainbow') {
      ctx.fillStyle = species.accent;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(-L / 2, -D * 0.13, L, D * 0.26);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = species.id === 'pike' ? 'rgba(232,236,192,0.8)' : species.accent;
    for (let i = 0; i < 46; i += 1) {
      const x = -L * 0.36 + rnd() * L * 0.78;
      const y = (rnd() - 0.5) * D * 0.8;
      const r = L * (0.006 + rnd() * 0.010);
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.5, r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'mottled') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 34; i += 1) {
      const x = -L * 0.38 + rnd() * L * 0.8;
      const y = (rnd() - 0.5) * D * 0.85;
      ctx.beginPath();
      ctx.ellipse(x, y, L * 0.02, D * 0.09, rnd(), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = species.accent;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1, L * 0.006);
    const rows = 5;
    for (let r = 0; r < rows; r += 1) {
      const y = -D * 0.34 + r * D * 0.17;
      for (let i = 0; i < 9; i += 1) {
        const x = -L * 0.34 + i * L * 0.085 + (r % 2) * L * 0.04;
        ctx.beginPath();
        ctx.arc(x, y, L * 0.045, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    if (species.id === 'koi') {
      ctx.fillStyle = 'rgba(255,250,220,0.75)';
      ctx.beginPath();
      ctx.ellipse(L * 0.05, -D * 0.18, L * 0.13, D * 0.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lateral line.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = Math.max(1, L * 0.005);
  ctx.beginPath();
  ctx.moveTo(L * 0.30, 0);
  ctx.quadraticCurveTo(0, D * 0.05, -L * 0.34, 0);
  ctx.stroke();
  ctx.restore();
}

function drawHead(ctx, L, D, species, mouthOpen) {
  const headX = L / 2 - L * (species.shape === 'long' ? 0.30 : 0.20);
  // Gill plate curve.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = Math.max(1.2, L * 0.008);
  ctx.beginPath();
  ctx.arc(headX + L * 0.04, 0, D * 0.42, -1.15, 1.15);
  ctx.stroke();
  // Bluegill's dark ear flap.
  if (species.id === 'bluegill') {
    ctx.fillStyle = species.accent;
    ctx.beginPath();
    ctx.ellipse(headX - L * 0.01, -D * 0.05, L * 0.035, D * 0.16, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye — walleye's famous glassy stare included.
  const eyeX = L / 2 - L * (species.shape === 'long' ? 0.24 : 0.13);
  const eyeY = -D * 0.14;
  const eyeR = Math.max(2.2, L * 0.022);
  ctx.fillStyle = species.id === 'walleye' ? '#e8e4c8' : '#f4f1e2';
  ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14181c';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.45, eyeY - eyeR * 0.35, eyeR * 0.22, 0, Math.PI * 2); ctx.fill();

  // Mouth. Bass gape, pike grin with teeth, carp lips, catfish whiskers.
  ctx.strokeStyle = 'rgba(20,16,10,0.8)';
  ctx.lineWidth = Math.max(1.4, L * 0.009);
  const gape = mouthOpen ? D * 0.16 : D * 0.03;
  ctx.beginPath();
  if (species.shape === 'long') {
    ctx.moveTo(L / 2 - L * 0.02, gape * 0.4);
    ctx.quadraticCurveTo(L / 2 - L * 0.16, D * 0.10 + gape, L / 2 - L * 0.27, D * 0.06);
  } else if (species.id === 'bass') {
    ctx.moveTo(L / 2 - L * 0.01, -gape);
    ctx.quadraticCurveTo(L / 2 - L * 0.10, D * 0.16 + gape, headX + L * 0.02, D * 0.10);
  } else {
    ctx.moveTo(L / 2 - L * 0.01, gape * 0.5);
    ctx.quadraticCurveTo(L / 2 - L * 0.07, D * 0.10 + gape, L / 2 - L * 0.13, D * 0.07);
  }
  ctx.stroke();

  if (species.shape === 'long') {
    ctx.fillStyle = '#f6f2dc';
    for (let i = 0; i < 7; i += 1) {
      const x = L / 2 - L * 0.05 - i * L * 0.03;
      ctx.beginPath();
      ctx.moveTo(x, D * 0.05 + gape * 0.5);
      ctx.lineTo(x - L * 0.008, D * 0.05 + gape * 0.5 + L * 0.016);
      ctx.lineTo(x - L * 0.018, D * 0.05 + gape * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (species.id === 'catfish' || species.id === 'carp' || species.id === 'koi') {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = Math.max(1.2, L * 0.007);
    const long = species.id === 'catfish' ? L * 0.20 : L * 0.10;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L / 2 - L * 0.05, side * D * 0.10);
      ctx.quadraticCurveTo(
        L / 2 + long * 0.22, side * D * 0.34,
        L / 2 - long * 0.55, side * D * 0.46,
      );
      ctx.stroke();
    }
  }
}

export function drawFish(ctx, species, lengthPx, opts = {}) {
  const { flip = false, thrash = 0, mouthOpen = false, silhouette = false, seed = 3 } = opts;
  const prop = PROPORTIONS[species.shape] || PROPORTIONS.sleek;
  const L = lengthPx;
  const D = L * prop.depth;
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(Math.sin(thrash) * 0.06);
  if (silhouette) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#10222e';
    drawTail(ctx, L, D, { ...species, fin: '#10222e' }, thrash);
    bodyPath(ctx, L, D, species.shape);
    ctx.fill();
    ctx.restore();
    return;
  }
  drawTail(ctx, L, D, species, thrash);
  drawFins(ctx, L, D, species, thrash);
  const grad = ctx.createLinearGradient(0, -D / 2, 0, D / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  bodyPath(ctx, L, D, species.shape);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,16,0.45)';
  ctx.lineWidth = Math.max(1, L * 0.006);
  ctx.stroke();
  paintPattern(ctx, L, D, species, seed);
  drawHead(ctx, L, D, species, mouthOpen);
  // Wet shine along the back.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = Math.max(1.4, L * 0.012);
  ctx.beginPath();
  ctx.moveTo(L * 0.30, -D * 0.34);
  ctx.quadraticCurveTo(0, -D * 0.52, -L * 0.30, -D * 0.22);
  ctx.stroke();
  ctx.restore();
}
