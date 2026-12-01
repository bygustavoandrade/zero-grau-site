// HOME hero: the lit disc with its curved spec band (SVG, 1440×940 design space)
// and the Eclipse drawn as particles — it assembles on arrival, turns to dust in the wind
// every few seconds (or on click/tap) and rebuilds itself; the mouse pushes particles aside.

const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const RAD = Math.PI / 180;

/* ---------------- disc + curved band ---------------- */
const C = { x: 720, y: -640 }, R1 = 1440, R2 = 1578, SPAN = 27, N = 5;
const P = (deg, R) => [C.x + R * Math.sin(deg * RAD), C.y + R * Math.cos(deg * RAD)];
const f = (n) => n.toFixed(1);

const ICONS = {
  turbo: '<circle cx="12" cy="14" r="7.5"/><circle cx="12" cy="14" r="2.6"/><path d="M12 6.5V3h11v7h-4.5"/><path d="M8 10.5l8 7M16 10.5l-8 7" opacity=".45"/>',
  chip: '<rect x="7" y="5" width="14" height="14" rx="1.5"/><rect x="11" y="9" width="6" height="6"/><path d="M10 2v3M14 2v3M18 2v3M10 19v3M14 19v3M18 19v3M4 9h3M4 15h3M21 9h3M21 15h3"/>',
  gauge: '<path d="M3 18a11 11 0 1 1 22 0"/><path d="M14 18l6-7"/><circle cx="14" cy="18" r="1.8"/><path d="M6.5 11.5l1.6 1.2M14 6v2M21.5 11.5l-1.6 1.2" opacity=".55"/>',
  exhaust: '<path d="M2 10h11l4-3h4M2 16h11l4 3h4"/><ellipse cx="23" cy="13" rx="3" ry="6.5"/><ellipse cx="23" cy="13" rx="1.4" ry="3.4"/>',
  spring: '<path d="M14 2v3M14 19v3"/><path d="M8 6h12L8 9h12L8 12h12L8 15h12L8 18h12"/>',
};

function arcSeg(a, b, r1, r2) {
  const [x1, y1] = P(a, r1), [x2, y2] = P(b, r1), [x3, y3] = P(b, r2), [x4, y4] = P(a, r2);
  return `M${f(x1)} ${f(y1)}A${r1} ${r1} 0 0 0 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${r2} ${r2} 0 0 1 ${f(x4)} ${f(y4)}Z`;
}

function buildRing(svg, specs) {
  const step = (SPAN * 2) / N;
  let segs = '';
  // filler segments beyond the five specs so the band runs off both edges
  for (let a = -SPAN - step * 3; a < SPAN + step * 3 - 0.01; a += step) {
    const k = Math.round((a + SPAN) / step);
    const main = k >= 0 && k < N, hot = k === 2;
    segs += `<path d="${arcSeg(a + 0.15, a + step - 0.15, R1 + 6, R2)}" fill="url(#${hot ? 'segHot' : main ? 'seg' : 'segFar'})" stroke="rgba(255,255,255,${main ? 0.1 : 0.05})"/>`;
  }
  const [rx1, ry1] = P(-62, R1), [rx2, ry2] = P(62, R1);
  let marks = '';
  for (let k = 0; k < N; k++) {
    const mid = -SPAN + step * (k + 0.5);
    const [dx, dy] = P(mid, R1);
    const hot = k === 2;
    marks += `<circle cx="${f(dx)}" cy="${f(dy)}" r="${hot ? 6 : 4.5}" fill="${hot ? '#b8e62a' : '#fff'}"/>`;
  }
  svg.innerHTML = `
    <defs>
      <radialGradient id="disc" gradientUnits="userSpaceOnUse" cx="720" cy="330" r="900">
        <stop offset="0" stop-color="#4a5c12"/><stop offset=".32" stop-color="#25300c"/><stop offset=".62" stop-color="#121510"/><stop offset="1" stop-color="#0b0c0c"/>
      </radialGradient>
      <radialGradient id="spot" gradientUnits="userSpaceOnUse" cx="720" cy="560" r="520">
        <stop offset="0" stop-color="#b8e62a" stop-opacity=".22"/><stop offset="1" stop-color="#b8e62a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="seg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#222327"/><stop offset="1" stop-color="#101113"/></linearGradient>
      <linearGradient id="segHot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2e31"/><stop offset="1" stop-color="#141517"/></linearGradient>
      <linearGradient id="segFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18191c"/><stop offset="1" stop-color="#0c0d0e"/></linearGradient>
      <linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="${f(rx1)}" y1="0" x2="${f(rx2)}" y2="0">
        <stop offset="0" stop-color="#b8e62a" stop-opacity="0"/><stop offset=".3" stop-color="#b8e62a" stop-opacity=".55"/><stop offset=".5" stop-color="#d8ff5a"/><stop offset=".7" stop-color="#b8e62a" stop-opacity=".55"/><stop offset="1" stop-color="#b8e62a" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <circle cx="${C.x}" cy="${C.y}" r="${R1}" fill="url(#disc)"/>
    <ellipse cx="720" cy="560" rx="560" ry="200" fill="url(#spot)"/>
    ${segs}
    <path d="M${f(rx1)} ${f(ry1)}A${R1} ${R1} 0 0 0 ${f(rx2)} ${f(ry2)}" fill="none" stroke="url(#rim)" stroke-width="12" opacity=".18"/>
    <path d="M${f(rx1)} ${f(ry1)}A${R1} ${R1} 0 0 0 ${f(rx2)} ${f(ry2)}" fill="none" stroke="url(#rim)" stroke-width="2.5"/>
    ${marks}`;

  // spec labels: HTML, placed on the band in % of the design box and rotated with it
  [...specs.children].forEach((li, k) => {
    const mid = -SPAN + step * (k + 0.5);
    const [x, y] = P(mid, (R1 + R2) / 2 + 4);
    li.style.left = (x / 1440) * 100 + '%';
    li.style.top = (y / 940) * 100 + '%';
    li.style.transform = `rotate(${-mid}deg)`;
    li.style.setProperty('--n', k);
    li.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 28 24" aria-hidden="true">${ICONS[li.dataset.ic] || ''}</svg>`);
  });
}

/* ---------------- the Eclipse in particles ---------------- */
const LIME = [184, 230, 42], WHITE = [240, 243, 247];
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pack = (r, g, b) => (b << 16) | (g << 8) | r; // little-endian RGBA without alpha

class CarDust {
  constructor(box, canvas, img) {
    this.box = box; this.canvas = canvas; this.img = img;
    this.ctx = canvas.getContext('2d');
    this.state = 'hidden';
    this.pointer = null;
    this.visible = true;
    this.raf = 0;
  }

  async init() {
    try { await this.img.decode(); } catch { /* still usable once loaded */ }
    if (!this.img.complete || !this.img.naturalWidth) await new Promise((r) => this.img.addEventListener('load', r, { once: true }));
    this.layout();
    let w = this.canvas.clientWidth;
    new ResizeObserver(() => {
      if (Math.abs(this.canvas.clientWidth - w) < 2) return;
      w = this.canvas.clientWidth;
      const s = this.state; this.layout();
      if (s !== 'hidden') this.toStatic();
    }).observe(this.box);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { threshold: 0.2 }).observe(this.box);
    this.bind();
    return this;
  }

  layout() {
    const cw = this.canvas.clientWidth, ch = this.canvas.clientHeight;
    if (!cw || !ch) { this.ok = false; return; }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.dpr = dpr;
    const W = (this.W = this.canvas.width = Math.round(cw * dpr));
    const H = (this.H = this.canvas.height = Math.round(ch * dpr));
    // the canvas is the car box grown by 22% left/right, 30% top, 16% bottom (room for dust)
    const cx = (W * 22) / 144, cwid = (W * 100) / 144, cy = (H * 30) / 146, chei = (H * 100) / 146;
    this.car = { x: cx, y: cy, w: cwid, h: chei };
    let data;
    try {
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const o = off.getContext('2d', { willReadFrequently: true });
      o.drawImage(this.img, cx, cy, cwid, chei);
      data = o.getImageData(0, 0, W, H).data;
    } catch { this.ok = false; return; } // e.g. file:// — keep the plain image
    const step = Math.max(2, Math.round(cwid / 430));
    this.step = step;
    const pts = [];
    for (let y = Math.floor(cy); y < cy + chei; y += step) {
      for (let x = Math.floor(cx); x < cx + cwid; x += step) {
        const i = (y * W + x) * 4;
        if (data[i + 3] > 150) pts.push(x, y, data[i], data[i + 1], data[i + 2]);
      }
    }
    const n = (this.n = pts.length / 5);
    this.tx = new Float32Array(n); this.ty = new Float32Array(n);
    this.x = new Float32Array(n); this.y = new Float32Array(n);
    this.sx = new Float32Array(n); this.sy = new Float32Array(n);
    this.vx = new Float32Array(n); this.vy = new Float32Array(n);
    this.a = new Float32Array(n); this.seed = new Float32Array(n);
    this.rel = new Uint8Array(n);
    this.col = new Uint32Array(n); this.dust = new Uint32Array(n);
    for (let k = 0; k < n; k++) {
      const j = k * 5;
      this.tx[k] = this.x[k] = pts[j]; this.ty[k] = this.y[k] = pts[j + 1];
      const r = pts[j + 2], g = pts[j + 3], b = pts[j + 4];
      const s = (this.seed[k] = Math.random());
      this.col[k] = pack(r, g, b);
      const t = s < 0.4 ? LIME : s < 0.6 ? WHITE : null;
      this.dust[k] = t ? pack((r + t[0] * 2) / 3, (g + t[1] * 2) / 3, (b + t[2] * 2) / 3) : this.col[k];
      this.a[k] = 1;
    }
    this.frame = new ImageData(W, H);
    this.buf = new Uint32Array(this.frame.data.buffer);
    this.ok = true;
  }

  bind() {
    const at = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * this.dpr, y: (e.clientY - r.top) * this.dpr };
    };
    this.box.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !this.ok || reduce) return;
      this.pointer = at(e);
      if (this.state === 'idle') { this.toParticles(); this.state = 'touch'; this.loop(); }
    });
    this.box.addEventListener('pointerleave', () => { this.pointer = null; });
    this.box.addEventListener('click', () => { if (this.state === 'idle' || this.state === 'touch') this.dissolve(); });
    // ambient: blow the car away now and then, then rebuild it
    setInterval(() => {
      if (this.state === 'idle' && this.visible && !document.hidden) this.dissolve();
    }, 9000);
  }

  toStatic() {
    this.state = 'idle';
    this.box.classList.add('static');
    this.box.classList.remove('dust');
    setTimeout(() => { if (this.state === 'idle') this.ctx.clearRect(0, 0, this.W, this.H); }, 450);
  }
  toParticles() {
    for (let k = 0; k < this.n; k++) { this.x[k] = this.tx[k]; this.y[k] = this.ty[k]; this.a[k] = 1; this.vx[k] = this.vy[k] = 0; }
    this.render();
    this.box.classList.remove('static');
  }

  intro() {
    if (!this.ok || reduce) { this.box.classList.add('static'); this.state = 'idle'; return; }
    const { W, H } = this;
    for (let k = 0; k < this.n; k++) {
      // arrives from the left like it is driving in, front first
      this.sx[k] = this.tx[k] - W * (0.35 + Math.random() * 0.55);
      this.sy[k] = this.ty[k] + (Math.random() - 0.5) * H * 0.35;
      this.a[k] = 0; this.rel[k] = 0;
    }
    this.begin('assemble', 1700, false);
  }

  dissolve() {
    if (!this.ok) return;
    if (this.state === 'idle') this.toParticles();
    this.rel.fill(0);
    this.box.classList.add('dust');
    this.begin('dissolve', 1200);
  }

  begin(state, dur, fromCurrent = true) {
    this.state = state; this.t0 = performance.now(); this.dur = dur; this.fromCurrent = fromCurrent;
    this.loop();
  }
  loop() { if (!this.raf) this.raf = requestAnimationFrame((t) => this.tick(t)); }

  tick(now) {
    this.raf = 0;
    const t = (now - this.t0) / this.dur;
    const { car } = this;
    let more = true;

    if (this.state === 'assemble' || this.state === 'reform') {
      let done = true;
      for (let k = 0; k < this.n; k++) {
        const front = (this.tx[k] - car.x) / car.w;
        const d = this.state === 'assemble' ? (1 - front) * 0.35 + this.seed[k] * 0.2 : front * 0.3 + this.seed[k] * 0.25;
        const p = Math.min(1, Math.max(0, (t - d) / 0.5));
        if (p < 1) done = false;
        const e = this.state === 'assemble' ? easeOut(p) : easeInOut(p);
        this.x[k] = this.sx[k] + (this.tx[k] - this.sx[k]) * e;
        this.y[k] = this.sy[k] + (this.ty[k] - this.sy[k]) * e;
        this.a[k] = Math.min(1, p * 1.6);
        if (p >= 1) this.rel[k] = 0;
      }
      this.render(this.state === 'reform');
      if (done) { this.toStatic(); more = false; }
    } else if (this.state === 'dissolve') {
      // the wind blows from the front: a sweep runs nose -> tail and releases the dust backwards
      const sweep = t * 1.3, time = now * 0.001, dpr = this.dpr;
      let alive = 0;
      for (let k = 0; k < this.n; k++) {
        if (!this.rel[k]) {
          const pos = 1 - (this.tx[k] - car.x) / car.w + this.seed[k] * 0.25;
          if (sweep > pos) {
            this.rel[k] = 1;
            this.vx[k] = -(1.2 + Math.random() * 4.5) * dpr;
            this.vy[k] = (-1.4 + Math.random() * 1.2) * dpr;
          } else { alive++; continue; }
        }
        this.vx[k] += Math.sin(this.y[k] * 0.012 + time * 3 + this.seed[k] * 7) * 0.08 * dpr;
        this.vy[k] += (Math.cos(this.x[k] * 0.01 + time * 2) * 0.06 - 0.03) * dpr;
        this.x[k] += this.vx[k]; this.y[k] += this.vy[k];
        this.a[k] -= 0.008 + this.seed[k] * 0.012;
        if (this.a[k] > 0.02) alive++;
      }
      this.render(true);
      if (alive === 0 || t > 3.2) {
        for (let k = 0; k < this.n; k++) { this.sx[k] = this.x[k]; this.sy[k] = this.y[k]; }
        this.box.classList.remove('dust');
        this.begin('reform', 1900);
        return;
      }
    } else if (this.state === 'touch') {
      const p = this.pointer, R = 90 * this.dpr, R2 = R * R;
      let moving = 0;
      for (let k = 0; k < this.n; k++) {
        let ax = (this.tx[k] - this.x[k]) * 0.07, ay = (this.ty[k] - this.y[k]) * 0.07;
        if (p) {
          const dx = this.x[k] - p.x, dy = this.y[k] - p.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) { const d = Math.sqrt(d2), s = ((R - d) / R) * 2.6 * this.dpr; ax += (dx / d) * s; ay += (dy / d) * s - s * 0.25; }
        }
        this.vx[k] = (this.vx[k] + ax) * 0.8; this.vy[k] = (this.vy[k] + ay) * 0.8;
        this.x[k] += this.vx[k]; this.y[k] += this.vy[k];
        if (Math.abs(this.x[k] - this.tx[k]) + Math.abs(this.y[k] - this.ty[k]) > 0.6) moving++;
      }
      this.render(false, true);
      if (!p && moving === 0) { this.toStatic(); more = false; }
    } else more = false;

    if (more) this.loop();
  }

  render(dusty = false, touch = false) {
    const { buf, W, H } = this;
    buf.fill(0);
    const s = this.step;
    for (let k = 0; k < this.n; k++) {
      const a = this.a[k];
      if (a <= 0.02) continue;
      const x0 = this.x[k] | 0, y0 = this.y[k] | 0;
      const released = this.rel[k] === 1;
      const sz = released ? Math.max(1, Math.round(s * (0.35 + a * 0.5))) : s;
      if (x0 < 0 || y0 < 0 || x0 + sz >= W || y0 + sz >= H) continue;
      let c = (dusty && released) || (touch && (Math.abs(this.x[k] - this.tx[k]) > 3)) ? this.dust[k] : this.col[k];
      c = (c | (((a * 255) | 0) << 24)) >>> 0;
      for (let yy = 0; yy < sz; yy++) {
        const row = (y0 + yy) * W + x0;
        for (let xx = 0; xx < sz; xx++) buf[row + xx] = c;
      }
    }
    this.ctx.putImageData(this.frame, 0, 0);
  }
}

export function initHero() {
  const svg = $('#hxRing'), specs = $('#hxSpecs');
  if (svg && specs) buildRing(svg, specs);
  const box = $('#hxCar');
  const dust = new CarDust(box, $('#carCanvas'), $('#carImg'));
  const ready = dust.init();
  return { intro: () => ready.then(() => dust.intro()), image: $('#carImg') };
}
