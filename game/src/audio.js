// Every sound at the Reed Gate is synthesised with WebAudio: water, a
// cast, a plop, the bite bell, reel clicks, a splash and market coins.
// No audio files, nothing loaded. M mutes; the first key or click wakes it.

let ctx = null;
let muted = false;
let ambientNodes = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  if (ctx) startWaterAmbience();
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, lowpass = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = lowpass;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

function startWaterAmbience() {
  if (!ctx || ambientNodes) return;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const amp = ctx.createGain(); amp.gain.value = muted ? 0 : 0.05;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start();
  ambientNodes = { amp };
}
export function refreshAmbience() {
  if (ambientNodes) ambientNodes.amp.gain.value = muted ? 0 : 0.05;
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.07, 2400); tone(700, 0.3, 'sine', 0.03, 180); },
  plop() { tone(320, 0.18, 'sine', 0.14, 90); noiseBurst(0.12, 0.06, 900); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite() { tone(1320, 0.22, 'triangle', 0.16); tone(1760, 0.3, 'triangle', 0.12, null, 0.09); },
  hook() { tone(520, 0.16, 'square', 0.06, 980); noiseBurst(0.2, 0.1, 1600); },
  reelClick() { tone(1900, 0.03, 'square', 0.025); },
  run() { noiseBurst(0.4, 0.08, 3000); tone(240, 0.35, 'sawtooth', 0.035, 420); },
  splash(big = false) { noiseBurst(big ? 0.6 : 0.3, big ? 0.16 : 0.09, 1100); tone(180, 0.3, 'sine', 0.08, 70); },
  landed() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, null, i * 0.09)); },
  coins() { [1568, 2093, 2637].forEach((f, i) => tone(f, 0.16, 'square', 0.045, null, i * 0.06)); },
  buy() { tone(784, 0.14, 'triangle', 0.12); tone(1175, 0.22, 'triangle', 0.12, null, 0.1); },
  denied() { tone(196, 0.25, 'square', 0.07, 147); },
  snap() { noiseBurst(0.08, 0.16, 5000); tone(1400, 0.2, 'sawtooth', 0.08, 200); },
  escape() { tone(660, 0.4, 'sine', 0.08, 220); noiseBurst(0.3, 0.07, 900); },
  dayEnd() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.16)); },
};
