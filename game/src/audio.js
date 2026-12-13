// Duskline — every sound is synthesised with WebAudio at the moment it is
// needed: the cast's whoosh, the bobber's plip, the bite alarm, reel clicks
// under strain, the catch jingle and a soft lake ambience of water and
// distant birds. No audio files, no network.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

function ensure() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    return false;
  }
  return true;
}

export function unlockAudio() {
  if (!ensure()) return;
  if (ctx.state === 'suspended') ctx.resume();
  if (!ambienceStarted) { ambienceStarted = true; startAmbience(); }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', vol = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(dur, { vol = 0.2, freq = 800, q = 0.8, delay = 0, sweepTo = null } = {}) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + dur * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export const sfx = {
  cast()    { noise(0.45, { vol: 0.16, freq: 500, sweepTo: 2400, q: 1.4 }); },
  plip()    { tone(620, 0.16, { vol: 0.18, slideTo: 180 }); noise(0.12, { vol: 0.1, freq: 1400 }); },
  nibble()  { tone(880, 0.07, { type: 'triangle', vol: 0.08 }); },
  bite()    { tone(1175, 0.12, { type: 'triangle', vol: 0.22 }); tone(1568, 0.18, { type: 'triangle', vol: 0.22, delay: 0.09 }); noise(0.25, { vol: 0.14, freq: 1100 }); },
  hook()    { noise(0.3, { vol: 0.2, freq: 900, sweepTo: 2600 }); tone(392, 0.15, { type: 'triangle', vol: 0.14 }); },
  splash(big = false) { noise(big ? 0.7 : 0.35, { vol: big ? 0.3 : 0.16, freq: 750, q: 0.5 }); },
  reelClick(strain) { tone(1400 + strain * 900, 0.03, { type: 'square', vol: 0.035 + strain * 0.05 }); },
  creak()   { tone(140, 0.3, { type: 'sawtooth', vol: 0.05, slideTo: 210 }); },
  snap()    { noise(0.15, { vol: 0.3, freq: 3200, q: 2 }); tone(220, 0.4, { vol: 0.16, slideTo: 70 }); },
  escape()  { tone(520, 0.35, { type: 'triangle', vol: 0.14, slideTo: 240 }); },
  caught(rarity = 0) {
    const base = [523, 587, 659, 784];
    const notes = rarity >= 3 ? [523, 659, 784, 1047, 1319] : rarity >= 2 ? [523, 659, 784, 1047] : base.slice(0, 3 + rarity);
    notes.forEach((f, i) => tone(f, 0.32, { type: 'triangle', vol: 0.18, delay: i * 0.09 }));
    noise(0.4, { vol: 0.12, freq: 900, delay: 0.05 });
  },
  coin()    { tone(1568, 0.1, { type: 'square', vol: 0.07 }); tone(2093, 0.22, { type: 'square', vol: 0.07, delay: 0.07 }); },
  buy()     { tone(784, 0.14, { type: 'triangle', vol: 0.16 }); tone(1047, 0.24, { type: 'triangle', vol: 0.16, delay: 0.09 }); },
  denied()  { tone(196, 0.2, { type: 'square', vol: 0.08 }); tone(185, 0.26, { type: 'square', vol: 0.08, delay: 0.12 }); },
  quest()   { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.16, delay: i * 0.1 })); },
  ui()      { tone(740, 0.06, { type: 'triangle', vol: 0.07 }); },
};

function startAmbience() {
  // Looping filtered noise as lapping water, kept very quiet.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  // Occasional distant bird, only while the tab is awake.
  const chirp = () => {
    if (!muted && ctx.state === 'running') {
      const f = 2200 + Math.random() * 900;
      tone(f, 0.12, { type: 'sine', vol: 0.025, slideTo: f * 1.25 });
      tone(f * 1.1, 0.1, { type: 'sine', vol: 0.02, slideTo: f * 0.9, delay: 0.16 });
    }
    setTimeout(chirp, 5000 + Math.random() * 9000);
  };
  setTimeout(chirp, 3500);
}
