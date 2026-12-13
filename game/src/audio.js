// audio.js — every sound is synthesized with WebAudio: no files, no network.
// Cast whoosh, bobber plip, bite splash, reel clicks, a creel-side chime.

let ctx = null;
let master = null;
let muted = false;
let ambientNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  return buf;
}

function burst({ dur = 0.2, freq = 800, q = 1, gain = 0.3, type = 'bandpass', sweepTo = null }) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

function tone({ freq = 440, dur = 0.2, gain = 0.15, type = 'sine', slideTo = null, delay = 0 }) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sfx = {
  cast() { burst({ dur: 0.45, freq: 500, sweepTo: 2400, q: 2.2, gain: 0.16 }); },
  plip() {
    tone({ freq: 620, slideTo: 240, dur: 0.16, gain: 0.14 });
    burst({ dur: 0.12, freq: 1800, gain: 0.08, type: 'highpass' });
  },
  nibble() { tone({ freq: 880, slideTo: 660, dur: 0.07, gain: 0.05 }); },
  bite() {
    burst({ dur: 0.3, freq: 900, sweepTo: 300, q: 0.8, gain: 0.34 });
    tone({ freq: 1180, dur: 0.12, gain: 0.1, type: 'triangle' });
    tone({ freq: 1560, dur: 0.16, gain: 0.09, type: 'triangle', delay: 0.09 });
  },
  hook() { burst({ dur: 0.18, freq: 1400, sweepTo: 500, gain: 0.2 }); },
  splash(big = false) {
    burst({ dur: big ? 0.55 : 0.3, freq: big ? 700 : 1100, sweepTo: 260, q: 0.7, gain: big ? 0.4 : 0.22 });
  },
  reelClick() { burst({ dur: 0.03, freq: 3200, q: 6, gain: 0.06 }); },
  dragScream() { tone({ freq: 2100, slideTo: 1500, dur: 0.22, gain: 0.045, type: 'sawtooth' }); },
  snap() {
    burst({ dur: 0.08, freq: 2600, q: 4, gain: 0.3 });
    tone({ freq: 1400, slideTo: 300, dur: 0.25, gain: 0.1, type: 'triangle' });
  },
  escape() { burst({ dur: 0.35, freq: 1000, sweepTo: 350, gain: 0.2 }); },
  landed() {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone({ freq: f, dur: 0.34, gain: 0.11, type: 'triangle', delay: i * 0.09 }));
    burst({ dur: 0.4, freq: 800, sweepTo: 300, gain: 0.18 });
  },
  coin() {
    tone({ freq: 1320, dur: 0.1, gain: 0.09, type: 'square' });
    tone({ freq: 1760, dur: 0.22, gain: 0.08, type: 'square', delay: 0.07 });
  },
  buy() { sfx.coin(); tone({ freq: 880, dur: 0.15, gain: 0.07, delay: 0.14 }); },
  denied() { tone({ freq: 196, dur: 0.18, gain: 0.1, type: 'triangle' }); },
  ui() { tone({ freq: 740, dur: 0.06, gain: 0.05 }); },
  dayEnd() {
    [392, 494, 587, 784].forEach((f, i) =>
      tone({ freq: f, dur: 0.5, gain: 0.09, type: 'sine', delay: i * 0.16 }));
  },
};

// Gentle looping water: filtered noise with a slow breathing LFO, plus the
// occasional synthesized bird chirp at dawn and dusk.
export function startAmbience() {
  if (!ensureAudio() || ambientNodes) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.016;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
  ambientNodes = { src, lfo };
}

export function birdChirp() {
  if (!ctx || muted) return;
  const base = 2200 + Math.random() * 900;
  tone({ freq: base, slideTo: base * 1.35, dur: 0.09, gain: 0.028 });
  tone({ freq: base * 1.15, slideTo: base * 0.85, dur: 0.11, gain: 0.024, delay: 0.13 });
}
