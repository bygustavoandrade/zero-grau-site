// Easings, frame-rate independent lerps and a tiny seekable timeline.
// Curves copied as numbers from the reference motion spec (.reanimate/zerograu/spec.md).

// ---- cubic-bezier (single or multi-segment SVG-like path "M0,0 C...") ----
function bezier1D(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}
function makePathEase(path) {
  const nums = path.replace(/[MC]/g, ' ').trim().split(/[\s,]+/).map(Number);
  // points: start + groups of 3 control points
  const pts = [];
  for (let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  const segs = [];
  for (let i = 0; i + 3 < pts.length; i += 3) segs.push([pts[i], pts[i + 1], pts[i + 2], pts[i + 3]]);
  // sample into a lookup table x -> y
  const N = 400, xs = [], ys = [];
  segs.forEach((s) => {
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      xs.push(bezier1D(s[0][0], s[1][0], s[2][0], s[3][0], t));
      ys.push(bezier1D(s[0][1], s[1][1], s[2][1], s[3][1], t));
    }
  });
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = xs.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] < x) lo = m; else hi = m; }
    const f = (x - xs[lo]) / Math.max(1e-6, xs[hi] - xs[lo]);
    return ys[lo] + (ys[hi] - ys[lo]) * f;
  };
}

const pIn = (p) => (t) => Math.pow(t, p);
const pOut = (p) => (t) => 1 - Math.pow(1 - t, p);
const pInOut = (p) => (t) => (t < 0.5 ? Math.pow(2 * t, p) / 2 : 1 - Math.pow(2 - 2 * t, p) / 2);

export const Ease = {
  none: (t) => t,
  linear: (t) => t,
  'power1.in': pIn(2), 'power1.out': pOut(2), 'power1.inOut': pInOut(2),
  'power2.in': pIn(3), 'power2.out': pOut(3), 'power2.inOut': pInOut(3),
  'power3.in': pIn(4), 'power3.out': pOut(4), 'power3.inOut': pInOut(4),
  'power4.in': pIn(5), 'power4.out': pOut(5), 'power4.inOut': pInOut(5),
  'sine.in': (t) => 1 - Math.cos((t * Math.PI) / 2),
  'sine.out': (t) => Math.sin((t * Math.PI) / 2),
  'sine.inOut': (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  'expo.out': (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOut1: makePathEase('M0,0 C0.5,0 0.1,1 1,1'),
  inOut2: makePathEase('M0,0 C0.56,0 0,1 1,1'),
  inOut3: makePathEase('M0,0 C0.6,0 0,1 1,1'),
  inOut4: makePathEase('M0,0 C0.4,0 -0.06,1 1,1'),
  entry_ease: makePathEase('M0,0 C0.358,0 0.336,0.209 0.442,0.519 0.59,0.952 0.768,0.918 1,1'),
  entry_ease_2: makePathEase('M0,0 C0.388,0.082 0.924,0.862 1,1'),
  entry_ease_3: makePathEase('M0,0 C0.272,0 0.472,0.454 0.496,0.496 0.66,0.79 0.685,1 1,1'),
  inOut5: makePathEase('M0,0 C0.171,0 0.77,-0.013 0.842,0.272 0.972,0.794 0.972,0.85 1,1'),
  igloo_ease_1: makePathEase('M0,0 C0.662,0.073 0.047,1 1,1'),
};
export const ease = (name, t) => (Ease[name] || Ease.linear)(t);

// ---- math helpers ----
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const fit = (v, a, b, c, d) => lerp(c, d, clamp((v - a) / (b - a), 0, 1));
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Frame ratio relative to 60 fps, updated by the loop.
export const Clock = { time: 0, delta: 1 / 60, ratio: 1 };
export const lerpCoefFPS = (k) => 1 - Math.pow(1 - k, Clock.ratio);
export const lerpFPS = (a, b, k) => lerp(a, b, lerpCoefFPS(k));
export const lerpFPSLimited = (a, b, k, maxStep) => {
  const n = lerpFPS(a, b, k);
  const lim = maxStep * Clock.ratio;
  return a + clamp(n - a, -lim, lim);
};
export const frictionFPS = (f) => Math.pow(f, Clock.ratio);

// ---- Timeline: seekable, GSAP-like fromTo tracks on plain objects ----
export class Timeline {
  constructor() { this.tracks = []; this.calls = []; this.duration = 0; this.time = -1; this.groups = null; }
  fromTo(target, from, to, opts = {}, at = 0) {
    const { duration = 1, ease: e = 'power1.out' } = opts;
    Object.keys(to).forEach((k) => {
      this.tracks.push({ target, key: k, from: from[k], to: to[k], start: at, dur: duration, ease: e });
    });
    this.duration = Math.max(this.duration, at + duration);
    this.groups = null;
    return this;
  }
  // to(): from = current value at build time of that property chain
  to(target, to, opts = {}, at = 0) {
    const from = {};
    Object.keys(to).forEach((k) => {
      const prev = this.tracks.filter((t) => t.target === target && t.key === k && t.start <= at);
      from[k] = prev.length ? prev[prev.length - 1].to : target[k];
    });
    return this.fromTo(target, from, to, opts, at);
  }
  set(target, vals, at = 0) { return this.fromTo(target, vals, vals, { duration: 0, ease: 'none' }, at); }
  call(fn, at = 0) { this.calls.push({ fn, at }); this.duration = Math.max(this.duration, at); return this; }
  _group() {
    const m = new Map();
    this.tracks.forEach((t) => {
      let g = m.get(t.target); if (!g) { g = new Map(); m.set(t.target, g); }
      let arr = g.get(t.key); if (!arr) { arr = []; g.set(t.key, arr); }
      arr.push(t);
    });
    m.forEach((g) => g.forEach((arr) => arr.sort((a, b) => a.start - b.start)));
    this.groups = m;
  }
  seek(time) {
    if (!this.groups) this._group();
    const prev = this.time;
    this.groups.forEach((g, target) => {
      g.forEach((arr, key) => {
        let active = null;
        for (const t of arr) if (t.start <= time) active = t;
        let v;
        if (!active) v = arr[0].from;
        else if (active.dur === 0) v = active.to;
        else v = lerp(active.from, active.to, ease(active.ease, clamp((time - active.start) / active.dur, 0, 1)));
        target[key] = v;
      });
    });
    if (prev >= 0 || prev === -1) this.calls.forEach((c) => { if (c.at > prev && c.at <= time) c.fn(); });
    this.time = time;
  }
  progress(p) { this.seek(p * this.duration); }
}

// Real-time player for a Timeline (intro animations).
export class Player {
  constructor(tl) { this.tl = tl; this.t = 0; this.playing = false; this.done = null; }
  play(from = 0) { this.t = from; this.playing = true; this.tl.time = from - 1e-6; return new Promise((r) => (this.done = r)); }
  update(dt) {
    if (!this.playing) return;
    this.t += dt;
    this.tl.seek(Math.min(this.t, this.tl.duration));
    if (this.t >= this.tl.duration) { this.playing = false; this.done && this.done(); }
  }
}

// Simple one-off tweens (detail open/close, autocenter)
const tweens = new Set();
export function tween(target, to, { duration = 1, ease: e = 'power1.out', delay = 0, onUpdate, onComplete } = {}) {
  // overwrite tweens touching same keys on same target
  tweens.forEach((tw) => { if (tw.target === target && Object.keys(to).some((k) => k in tw.to)) tweens.delete(tw); });
  const tw = { target, to, from: {}, duration, ease: e, t: -delay, onUpdate, onComplete, started: false };
  tweens.add(tw);
  return tw;
}
export function killTweensOf(target) { tweens.forEach((tw) => { if (tw.target === target) tweens.delete(tw); }); }
export function updateTweens(dt) {
  tweens.forEach((tw) => {
    tw.t += dt;
    if (tw.t < 0) return;
    if (!tw.started) { tw.started = true; Object.keys(tw.to).forEach((k) => (tw.from[k] = tw.target[k])); }
    const p = tw.duration <= 0 ? 1 : clamp(tw.t / tw.duration, 0, 1);
    const e = ease(tw.ease, p);
    Object.keys(tw.to).forEach((k) => (tw.target[k] = lerp(tw.from[k], tw.to[k], e)));
    tw.onUpdate && tw.onUpdate();
    if (p >= 1) { tweens.delete(tw); tw.onComplete && tw.onComplete(); }
  });
}
