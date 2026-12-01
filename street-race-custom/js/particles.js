// Brand logos made of particles: they assemble when scrolled into view and
// disintegrate into neon dust on hover / tap (and now and then on their own).
import { BRANDS } from './brands.js';

const COLORS = ['#e9ecf2', '#c4f82a', '#ff2bd6', '#9a9fb0'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const active = new Set();
let raf = 0;
function loop(now) {
  active.forEach((p) => { if (!p.tick(now)) active.delete(p); });
  raf = active.size ? requestAnimationFrame(loop) : 0;
}
function wake(p) { active.add(p); if (!raf) raf = requestAnimationFrame(loop); }

class LogoParticles {
  constructor(cell, brand) {
    this.cell = cell;
    this.brand = brand;
    this.path = new Path2D(brand.path);
    this.canvas = document.createElement('canvas');
    cell.prepend(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.state = 'hidden';
    this.hover = false;
    this.build();
    new ResizeObserver(() => { const s = this.state; this.build(); if (s === 'idle' || s === 'hidden') this.drawStatic(); }).observe(cell);
  }

  build() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.cell.clientWidth, h = this.cell.clientHeight;
    if (!w || !h) return;
    this.dpr = dpr;
    this.W = this.canvas.width = Math.round(w * dpr);
    this.H = this.canvas.height = Math.round(h * dpr);
    // logo raster (offscreen)
    const size = Math.min(w, h) * 0.44 * dpr;
    const ox = (this.W - size) / 2, oy = (this.H - size) / 2 - this.H * 0.04;
    const off = document.createElement('canvas');
    off.width = this.W; off.height = this.H;
    const o = off.getContext('2d');
    const g = o.createLinearGradient(0, oy, 0, oy + size);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#dfe2e8'); g.addColorStop(0.55, '#8f949e'); g.addColorStop(1, '#eef0f4');
    o.save(); o.translate(ox, oy); o.scale(size / 24, size / 24); o.fillStyle = g; o.fill(this.path, 'evenodd'); o.restore();
    this.off = off;
    // sample
    const step = Math.max(2, Math.round(size / 78));
    const data = o.getImageData(0, 0, this.W, this.H).data;
    const pts = [];
    for (let y = Math.floor(oy); y < oy + size; y += step) {
      for (let x = Math.floor(ox); x < ox + size; x += step) {
        const i = (y * this.W + x) * 4;
        if (data[i + 3] > 120) pts.push(x, y, data[i]);
      }
    }
    const n = pts.length / 3;
    this.n = n; this.step = step; this.box = { ox, oy, size };
    this.tx = new Float32Array(n); this.ty = new Float32Array(n);
    this.x = new Float32Array(n); this.y = new Float32Array(n);
    this.sx = new Float32Array(n); this.sy = new Float32Array(n);
    this.vx = new Float32Array(n); this.vy = new Float32Array(n);
    this.a = new Float32Array(n); this.lum = new Float32Array(n);
    this.seed = new Float32Array(n); this.col = new Uint8Array(n); this.rel = new Uint8Array(n);
    for (let k = 0; k < n; k++) {
      this.tx[k] = this.x[k] = pts[k * 3];
      this.ty[k] = this.y[k] = pts[k * 3 + 1];
      this.lum[k] = 0.45 + (pts[k * 3 + 2] / 255) * 0.55;
      this.seed[k] = Math.random();
      this.a[k] = 1;
    }
  }

  drawStatic() {
    const c = this.ctx;
    c.clearRect(0, 0, this.W, this.H);
    if (this.state === 'hidden' && !reduce) return;
    c.drawImage(this.off, 0, 0);
  }

  drawParticles() {
    const c = this.ctx, s = this.step * 0.82;
    c.clearRect(0, 0, this.W, this.H);
    for (let ci = 0; ci < COLORS.length; ci++) {
      c.fillStyle = COLORS[ci];
      for (let k = 0; k < this.n; k++) {
        if (this.col[k] !== ci) continue;
        const a = this.a[k];
        if (a <= 0.01) continue;
        c.globalAlpha = a;
        const sz = ci === 0 ? s : s * (0.6 + a * 0.5);
        c.fillRect(this.x[k], this.y[k], sz, sz);
      }
    }
    c.globalAlpha = 1;
  }

  // ---- states ----
  assemble(fromCurrent = false, delay = 0) {
    if (reduce) { this.state = 'idle'; this.drawStatic(); return; }
    const W = this.W, H = this.H;
    for (let k = 0; k < this.n; k++) {
      if (fromCurrent) { this.sx[k] = this.x[k]; this.sy[k] = this.y[k]; }
      else {
        const ang = this.seed[k] * Math.PI * 2;
        const r = (0.35 + Math.random() * 0.75) * Math.max(W, H);
        this.sx[k] = W / 2 + Math.cos(ang) * r;
        this.sy[k] = H / 2 + Math.sin(ang) * r * 0.6;
      }
      this.col[k] = this.seed[k] < 0.08 ? 1 : this.seed[k] < 0.12 ? 2 : 0;
      this.rel[k] = 0;
    }
    this.state = 'assembling';
    this.t0 = performance.now() + delay;
    this.dur = fromCurrent ? 1100 : 1500;
    this.fromCurrent = fromCurrent;
    this.cell.classList.remove('gone');
    wake(this);
  }

  dissolve() {
    if (reduce || this.state === 'dissolving' || this.state === 'gone' || this.state === 'hidden') return;
    if (this.state === 'idle') for (let k = 0; k < this.n; k++) { this.x[k] = this.tx[k]; this.y[k] = this.ty[k]; this.a[k] = this.lum[k]; }
    this.rel.fill(0);
    this.state = 'dissolving';
    this.t0 = performance.now();
    this.dur = 1000;
    wake(this);
  }

  tick(now) {
    if (now < this.t0) return true;
    const t = (now - this.t0) / this.dur;
    const { ox, size } = this.box;
    if (this.state === 'assembling') {
      let done = true;
      for (let k = 0; k < this.n; k++) {
        // stagger left -> right with jitter
        const d = ((this.tx[k] - ox) / size) * 0.35 + this.seed[k] * 0.25;
        let p = Math.min(1, Math.max(0, (t - d) / 0.55));
        if (p < 1) done = false;
        const e = this.fromCurrent ? easeInOut(p) : easeOut(p);
        this.x[k] = this.sx[k] + (this.tx[k] - this.sx[k]) * e;
        this.y[k] = this.sy[k] + (this.ty[k] - this.sy[k]) * e;
        this.a[k] = Math.min(1, p * 1.8) * this.lum[k];
        if (p > 0.92 && this.col[k] !== 0) this.col[k] = 0;
      }
      if (done) { this.state = 'idle'; this.drawStatic(); this.cell.classList.add('ready'); return false; }
      this.drawParticles();
      return true;
    }
    if (this.state === 'dissolving' || this.state === 'gone') {
      // a sweep runs left -> right; particles behind it are released as dust
      const sweep = t * 1.25;
      let alive = 0;
      const time = now * 0.001;
      for (let k = 0; k < this.n; k++) {
        if (!this.rel[k]) {
          const pos = (this.tx[k] - ox) / size + this.seed[k] * 0.22;
          if (sweep > pos) {
            this.rel[k] = 1;
            this.vx[k] = (0.6 + Math.random() * 2.4) * this.dpr;
            this.vy[k] = (-0.3 - Math.random() * 1.4) * this.dpr;
            const s = this.seed[k];
            this.col[k] = s < 0.32 ? 1 : s < 0.5 ? 2 : s < 0.62 ? 3 : 0;
          } else { alive++; continue; }
        }
        // turbulent drift
        this.vx[k] += Math.sin(this.y[k] * 0.018 + time * 3 + this.seed[k] * 9) * 0.06 * this.dpr;
        this.vy[k] += (Math.cos(this.x[k] * 0.015 + time * 2.4) * 0.05 - 0.025) * this.dpr;
        this.vx[k] *= 0.985; this.vy[k] *= 0.985;
        this.x[k] += this.vx[k]; this.y[k] += this.vy[k];
        this.a[k] -= 0.009 + this.seed[k] * 0.014;
        if (this.a[k] > 0.01) alive++;
      }
      this.drawParticles();
      if (alive === 0) {
        this.state = 'gone';
        this.cell.classList.add('gone');
        if (!this.hover) { this.assemble(true, 120); return true; }
        return false;
      }
      return true;
    }
    return false;
  }

  enter() { this.hover = true; this.dissolve(); }
  leave() {
    this.hover = false;
    if (this.state === 'gone') this.assemble(true, 60);
  }
}

export function initBrands(grid) {
  const cells = BRANDS.map((b, i) => {
    const cell = document.createElement('div');
    cell.className = 'bcell' + (i < 3 ? ' home' : '');
    cell.setAttribute('role', 'img');
    cell.setAttribute('aria-label', b.name);
    cell.innerHTML = `<span class="bnum">${String(i + 1).padStart(2, '0')}</span><span class="bname" aria-hidden="true">${b.name}</span><div class="bmeta"><b>${b.name}</b><span>${b.tag}</span></div>`;
    grid.appendChild(cell);
    return cell;
  });
  const parts = cells.map((c, i) => new LogoParticles(c, BRANDS[i]));
  parts.forEach((p, i) => {
    const c = cells[i];
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') p.enter(); });
    c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') p.leave(); });
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      p.dissolve(); // touch: dissolve then reform by itself
    });
  });

  if (reduce) { parts.forEach((p) => { p.state = 'idle'; p.drawStatic(); }); return; }

  let started = false, visible = false;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      visible = e.isIntersecting;
      if (e.isIntersecting && !started) {
        started = true;
        parts.forEach((p, i) => p.assemble(false, i * 110));
      }
    });
  }, { threshold: 0.25 });
  io.observe(grid);

  // ambient: every few seconds one random logo turns to dust and rebuilds itself
  setInterval(() => {
    if (!visible || document.hidden) return;
    const idle = parts.filter((p) => p.state === 'idle' && !p.hover);
    if (idle.length < parts.length - 1) return;
    idle[(Math.random() * idle.length) | 0].dissolve();
  }, 2600);
}
