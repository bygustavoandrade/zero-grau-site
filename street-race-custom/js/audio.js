// Synthesised engine / exhaust sound (Web Audio, no audio files).
// rev(profile): idle -> throttle blip -> back to idle, with crackles on overrun.

export const PROFILES = {
  stock: { cut: 520, drive: 1.6, gain: 0.32, pops: 0, label: 'Original' },
  sport: { cut: 950, drive: 3.5, gain: 0.42, pops: 0, label: 'Esportivo' },
  full: { cut: 1500, drive: 6, gain: 0.48, pops: 3, label: 'Full inox' },
  valve: { cut: 2300, drive: 9, gain: 0.52, pops: 6, label: 'Full inox + válvula' },
};

let ctx = null;
let master = null;
let noiseBuf = null;
let playing = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function curve(k) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i * 2) / n - 1; c[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); }
  return c;
}

export function stop() {
  if (!playing) return;
  const { out, nodes } = playing;
  const t = ctx.currentTime;
  out.gain.cancelScheduledValues(t);
  out.gain.setTargetAtTime(0, t, 0.05);
  nodes.forEach((n) => { try { n.stop(t + 0.3); } catch {} });
  playing = null;
}

/** Plays a rev. `short` = quick throttle blip (UI hover). Returns duration in ms. */
export function rev(name = 'full', { short = false } = {}) {
  if (!ensure()) return 0;
  stop();
  const p = PROFILES[name] || PROFILES.full;
  const t0 = ctx.currentTime + 0.02;
  const idle = 30, peak = short ? 95 : 140;
  const tUp = t0 + (short ? 0.05 : 0.45);
  const tPeak = tUp + (short ? 0.22 : 0.5);
  const tHold = tPeak + (short ? 0.02 : 0.18);
  const tDown = tHold + (short ? 0.45 : 1.0);
  const tEnd = tDown + (short ? 0.25 : 0.7);

  const out = ctx.createGain();
  out.gain.setValueAtTime(0, t0);
  out.gain.linearRampToValueAtTime(p.gain * 0.55, t0 + 0.08);
  out.gain.linearRampToValueAtTime(p.gain, tPeak);
  out.gain.linearRampToValueAtTime(p.gain * 0.6, tDown);
  out.gain.linearRampToValueAtTime(0, tEnd);
  out.connect(master);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 3.5;
  lp.frequency.setValueAtTime(p.cut * 0.5, t0);
  lp.frequency.exponentialRampToValueAtTime(p.cut * 1.4, tPeak);
  lp.frequency.exponentialRampToValueAtTime(p.cut * 0.55, tDown);
  const shaper = ctx.createWaveShaper();
  shaper.curve = curve(p.drive * 4); shaper.oversample = '2x';
  shaper.connect(lp).connect(out);

  const freq = (param, mult) => {
    param.setValueAtTime(idle * mult, t0);
    param.setValueAtTime(idle * mult, tUp);
    param.exponentialRampToValueAtTime(peak * mult, tPeak);
    param.setValueAtTime(peak * mult, tHold);
    param.exponentialRampToValueAtTime(idle * 1.05 * mult, tDown);
  };

  const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; freq(o1.frequency, 1);
  const o2 = ctx.createOscillator(); o2.type = 'square'; freq(o2.frequency, 0.5);
  const o3 = ctx.createOscillator(); o3.type = 'sawtooth'; freq(o3.frequency, 2.01);
  const g1 = ctx.createGain(); g1.gain.value = 0.55;
  const g2 = ctx.createGain(); g2.gain.value = 0.35;
  const g3 = ctx.createGain(); g3.gain.value = 0.12;
  // cylinder "burble": amplitude modulation at half firing rate
  const am = ctx.createGain(); am.gain.value = 0.6;
  const lfo = ctx.createOscillator(); lfo.type = 'square'; freq(lfo.frequency, 0.5);
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.4;
  lfo.connect(lfoG).connect(am.gain);
  o1.connect(g1).connect(am); o2.connect(g2).connect(am); o3.connect(g3).connect(am);
  am.connect(shaper);

  // exhaust rasp
  const nz = ctx.createBufferSource(); nz.buffer = noiseBuf; nz.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(400, t0); bp.frequency.exponentialRampToValueAtTime(1600, tPeak); bp.frequency.exponentialRampToValueAtTime(380, tDown);
  const nG = ctx.createGain(); nG.gain.value = 0.05 + p.drive * 0.008;
  nz.connect(bp).connect(nG).connect(shaper);

  const nodes = [o1, o2, o3, lfo, nz];
  nodes.forEach((n) => { n.start(t0); n.stop(tEnd + 0.05); });

  // overrun crackles / pops
  for (let i = 0; i < p.pops; i++) {
    const at = tHold + 0.12 + Math.random() * (tDown - tHold);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.6 + Math.random() * 0.6;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + Math.random() * 1600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.9 + Math.random() * 0.6, at + 0.004); g.gain.exponentialRampToValueAtTime(0.001, at + 0.05 + Math.random() * 0.06);
    s.connect(f).connect(g).connect(master);
    s.start(at, Math.random() * 0.5); s.stop(at + 0.14);
    nodes.push(s);
  }

  playing = { out, nodes };
  const ms = (tEnd - t0) * 1000;
  setTimeout(() => { if (playing && playing.out === out) playing = null; }, ms + 100);
  return ms;
}
