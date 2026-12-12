// HOME hero: the lit disc with its curved spec band (SVG, 1440×940 design space)
// and the showcase car (GT3 RS) as a living 3D cloud of beads (WebGL).

import * as THREE from '../vendor/three/three.module.js';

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
    marks += `<circle cx="${f(dx)}" cy="${f(dy)}" r="${hot ? 6 : 4.5}" fill="${hot ? '#f2121a' : '#fff'}"/>`;
  }
  svg.innerHTML = `
    <defs>
      <radialGradient id="disc" gradientUnits="userSpaceOnUse" cx="720" cy="330" r="900">
        <stop offset="0" stop-color="#5c1214"/><stop offset=".32" stop-color="#300c0e"/><stop offset=".62" stop-color="#151011"/><stop offset="1" stop-color="#0b0c0c"/>
      </radialGradient>
      <radialGradient id="spot" gradientUnits="userSpaceOnUse" cx="720" cy="560" r="520">
        <stop offset="0" stop-color="#f2121a" stop-opacity=".22"/><stop offset="1" stop-color="#f2121a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="seg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#222327"/><stop offset="1" stop-color="#101113"/></linearGradient>
      <linearGradient id="segHot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2e31"/><stop offset="1" stop-color="#141517"/></linearGradient>
      <linearGradient id="segFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18191c"/><stop offset="1" stop-color="#0c0d0e"/></linearGradient>
      <linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="${f(rx1)}" y1="0" x2="${f(rx2)}" y2="0">
        <stop offset="0" stop-color="#f2121a" stop-opacity="0"/><stop offset=".3" stop-color="#f2121a" stop-opacity=".55"/><stop offset=".5" stop-color="#ff5a5f"/><stop offset=".7" stop-color="#f2121a" stop-opacity=".55"/><stop offset="1" stop-color="#f2121a" stop-opacity="0"/>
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

/* ---------------- the showcase car as a 3D particle cloud (WebGL) ----------------
   No photo is ever shown: the cut-out image is only read to place ~35k beads.
   Each bead gets a colour from the photo and a depth from how far it sits inside the
   silhouette, so the car has volume. The beads breathe, the car floats and turns a little
   towards the mouse, beads near the cursor are pushed away, it arrives from the left on load
   and blows away as dust when the page scrolls (or on click) and rebuilds itself. */

const VERT = `
  uniform float uTime, uAssemble, uDissolve, uScale, uHalfW, uMouseOn, uRadius;
  uniform vec2 uMouse;
  attribute vec3 aColor;
  attribute vec4 aSeed;
  varying vec3 vColor;
  varying float vAlpha;
  float ease(float t) { return 1.0 - pow(1.0 - t, 3.0); }
  void main() {
    vec3 p = position;
    float front = clamp(p.x / uHalfW * 0.5 + 0.5, 0.0, 1.0);

    // arrival: beads fly in from the left, the nose first
    float ta = clamp((uAssemble * 1.7 - (1.0 - front) * 0.5 - aSeed.x * 0.35), 0.0, 1.0);
    vec3 start = p + vec3(-16.0 - aSeed.y * 10.0, (aSeed.z - 0.5) * 7.0, (aSeed.w - 0.5) * 8.0);
    p = mix(start, p, ease(ta));

    // breathing
    p += 0.03 * vec3(sin(uTime * 1.3 + aSeed.x * 40.0), cos(uTime * 1.1 + aSeed.y * 31.0), sin(uTime * 0.9 + aSeed.z * 23.0));

    // wind: a sweep runs nose -> tail and blows the beads backwards and up
    float k = clamp(uDissolve * 1.9 - (1.0 - front) * 0.75 - aSeed.x * 0.3, 0.0, 1.0);
    float k2 = k * k;
    p += vec3(-k2 * (5.0 + aSeed.y * 12.0),
              k * (aSeed.z - 0.35) * 2.6 + k2 * (0.8 + aSeed.w * 2.2),
              (aSeed.w - 0.5) * k * 5.0);
    p.y += sin(p.x * 1.7 + uTime * 2.0 + aSeed.y * 6.0) * 0.35 * k;

    // the cursor pushes beads aside (and towards the camera)
    vec2 d = p.xy - uMouse;
    float dist = length(d);
    float f = (1.0 - smoothstep(0.0, uRadius, dist)) * uMouseOn * (1.0 - k);
    p.xy += normalize(d + 1e-4) * f * (0.28 + aSeed.y * 0.25);
    p.z += f * (0.5 + aSeed.z * 0.4);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uScale * (0.75 + aSeed.w * 0.5) * (1.0 - k * 0.45) / -mv.z;
    vColor = mix(aColor, vec3(0.95, 0.08, 0.1), k * 0.55 * step(0.45, aSeed.z));
    vAlpha = ta * (1.0 - smoothstep(0.55, 1.0, k));
  }`;

const FRAG = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(c, c);
    if (r2 > 1.0 || vAlpha < 0.02) discard;
    vec3 n = vec3(c.x, -c.y, sqrt(1.0 - r2));
    vec3 L = normalize(vec3(-0.45, 0.65, 0.62));
    float diff = max(dot(n, L), 0.0);
    float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 22.0);
    vec3 col = vColor * (0.28 + 0.9 * diff) + spec * 0.28;
    gl_FragColor = vec4(col, vAlpha);
  }`;

class CarCloud {
  constructor(box, canvas, src) {
    this.box = box; this.canvas = canvas;
    this.image = new Image();
    this.image.decoding = 'async';
    this.image.src = src;
    this.visible = true;
    this.mouse = { x: 0, y: 0, on: 0, tx: 0, ty: 0, inside: false };
    this.tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    this.assemble = 0; this.assembling = false;
    this.burst = 0; this.burstT = -1;
    this.scrollDis = 0;
  }

  async init() {
    try { await this.image.decode(); } catch { await new Promise((r) => { if (this.image.complete) r(); else this.image.onload = r; }); }
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
    } catch { this.fallback(); return this; }
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.build();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.box);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.loop(); }, { threshold: 0.05 }).observe(this.box);
    this.bind();
    if (reduce) { this.assemble = 1; this.render(0); }
    return this;
  }

  build() {
    const img = this.image, iw = img.naturalWidth, ih = img.naturalHeight;
    const small = innerWidth < 700;
    const cols = small ? 240 : 360;
    const rows = Math.round((cols * ih) / iw);
    const off = document.createElement('canvas'); off.width = cols; off.height = rows;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, cols, rows);
    const px = o.getImageData(0, 0, cols, rows).data;
    // inside-ness: chamfer distance to the silhouette edge -> depth (body bulges towards the camera)
    const inside = new Float32Array(cols * rows);
    for (let i = 0; i < cols * rows; i++) inside[i] = px[i * 4 + 3] > 140 ? 1e6 : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? 0 : inside[y * cols + x]);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x; if (!inside[i]) continue;
      inside[i] = Math.min(inside[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414);
    }
    for (let y = rows - 1; y >= 0; y--) for (let x = cols - 1; x >= 0; x--) {
      const i = y * cols + x; if (!inside[i]) continue;
      inside[i] = Math.min(inside[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414);
    }
    let dmax = 1; for (let i = 0; i < inside.length; i++) if (inside[i] > dmax && inside[i] < 1e5) dmax = inside[i];

    const W = 10, H = (W * ih) / iw, sp = W / cols;
    this.halfW = W / 2; this.halfH = H / 2; this.spacing = sp;
    const pos = [], col = [], seed = [];
    const push = (x, y, z, r, g, b) => {
      pos.push(x, y, z); col.push(r, g, b);
      seed.push(Math.random(), Math.random(), Math.random(), Math.random());
    };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (!inside[i]) continue;
      const j = i * 4;
      // photo colour, lifted a little so dark parts still read as beads
      const r = Math.pow(px[j] / 255, 0.72), g = Math.pow(px[j + 1] / 255, 0.72), b = Math.pow(px[j + 2] / 255, 0.72);
      const d = inside[i] / dmax;
      const wx = (x + 0.5) * sp - W / 2 + (Math.random() - 0.5) * sp * 0.7;
      const wy = H / 2 - (y + 0.5) * sp + (Math.random() - 0.5) * sp * 0.7;
      const wz = Math.sqrt(d) * 1.5 + (Math.random() - 0.5) * 0.06;
      push(wx, wy, wz, r, g, b);
      // loose beads around the outline, like a scan that is not quite finished
      if (inside[i] <= 2 && Math.random() < 0.16) {
        const a = Math.random() * Math.PI * 2, rr = sp * (2 + Math.random() * 6);
        push(wx + Math.cos(a) * rr, wy + Math.sin(a) * rr, wz + (Math.random() - 0.5) * 0.5, r * 0.85, g * 0.85, b * 0.85);
      }
    }
    // a faint haze of stray beads around the car
    for (let n = 0; n < 320; n++) {
      push((Math.random() - 0.5) * W * 1.15, (Math.random() - 0.62) * H * 1.15, (Math.random() - 0.5) * 2.2, 0.6, 0.48, 0.48);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
    this.uniforms = {
      uTime: { value: 0 }, uAssemble: { value: 0 }, uDissolve: { value: 0 }, uScale: { value: 1 },
      uHalfW: { value: W / 2 }, uMouse: { value: new THREE.Vector2(99, 99) }, uMouseOn: { value: 0 }, uRadius: { value: 0.5 },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, transparent: true, depthWrite: true });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.group.add(this.points);
    this.count = pos.length / 3;
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h || !this.renderer) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    // the canvas is the car box grown 22% left/right, 30% top and 16% bottom
    const visW = 10 * 1.44, visH = visW / cam.aspect;
    const t = Math.tan((cam.fov * RAD) / 2);
    const D = visH / (2 * t);
    const offY = ((30 + 50) / 146 - 0.5) * visH;
    cam.position.set(0, offY, D);
    cam.lookAt(0, offY, 0);
    cam.updateProjectionMatrix();
    this.dist = D;
    this.uniforms.uScale.value = this.spacing * 1.25 * (h * dpr) / (2 * t);
    this.render(performance.now());
  }

  bind() {
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.75), hit = new THREE.Vector3();
    const hero = this.box.closest('.hx') || this.box;
    hero.addEventListener('pointermove', (e) => {
      const r = this.canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.tilt.tx = Math.max(-1, Math.min(1, ndc.x));
      this.tilt.ty = Math.max(-1, Math.min(1, ndc.y));
      ray.setFromCamera(ndc, this.camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        this.group.worldToLocal(hit);
        this.mouse.tx = hit.x; this.mouse.ty = hit.y;
        this.mouse.inside = Math.abs(hit.x) < this.halfW * 1.08 && Math.abs(hit.y) < this.halfH * 1.1;
      }
      this.loop();
    });
    hero.addEventListener('pointerleave', () => { this.mouse.inside = false; this.tilt.tx = 0; this.tilt.ty = 0; });
    this.box.addEventListener('click', () => { if (this.burstT < 0) { this.burstT = performance.now(); this.loop(); } });
    this.box.style.cursor = 'pointer';
  }

  setScroll(p) { this.scrollDis = p; this.loop(); }

  intro() {
    if (reduce || !this.renderer) { this.assemble = 1; this.render(0); return; }
    this.assembling = true; this.t0 = performance.now();
    this.loop();
  }

  loop() { if (!this.raf && this.renderer) this.raf = requestAnimationFrame((t) => { this.raf = 0; this.frame(t); }); }

  frame(now) {
    if (!this.visible || document.hidden) return;
    if (this.assembling) {
      this.assemble = Math.min(1, (now - this.t0) / 2600);
      if (this.assemble >= 1) this.assembling = false;
    }
    if (this.burstT >= 0) {
      const t = (now - this.burstT) / 4200; // out 0-45%, hold, back in
      this.burst = t < 0.45 ? Math.sin((t / 0.45) * Math.PI / 2) : t < 0.55 ? 1 : t < 1 ? Math.cos(((t - 0.55) / 0.45) * Math.PI / 2) : 0;
      if (t >= 1) { this.burstT = -1; this.burst = 0; }
    }
    const m = this.mouse;
    m.x += (m.tx - m.x) * 0.18; m.y += (m.ty - m.y) * 0.18;
    m.on += ((m.inside ? 1 : 0) - m.on) * 0.08;
    this.tilt.x += (this.tilt.tx - this.tilt.x) * 0.05;
    this.tilt.y += (this.tilt.ty - this.tilt.y) * 0.05;
    this.render(now);
    this.loop(); // the cloud is always alive while it is on screen
  }

  render(now) {
    if (!this.renderer) return;
    const u = this.uniforms, t = now * 0.001;
    u.uTime.value = reduce ? 0 : t;
    u.uAssemble.value = this.assemble;
    u.uDissolve.value = Math.min(1, Math.max(this.scrollDis, this.burst));
    u.uMouse.value.set(this.mouse.x, this.mouse.y);
    u.uMouseOn.value = this.mouse.on;
    const sway = reduce ? 0 : Math.sin(t * 0.35) * 0.05;
    this.group.rotation.y = -0.1 + this.tilt.x * 0.22 + sway;
    this.group.rotation.x = 0.04 - this.tilt.y * 0.08;
    this.group.position.y = reduce ? 0 : Math.sin(t * 0.8) * 0.05;
    this.box.classList.toggle('dust', u.uDissolve.value > 0.25);
    this.renderer.render(this.scene, this.camera);
  }

  fallback() {
    // no WebGL: draw the beads once with 2D canvas (still no photo)
    const c = this.canvas, x = c.getContext('2d');
    const w = (c.width = c.clientWidth), h = (c.height = c.clientHeight);
    const img = this.image, cols = 200, rows = Math.round((cols * img.naturalHeight) / img.naturalWidth);
    const off = document.createElement('canvas'); off.width = cols; off.height = rows;
    const o = off.getContext('2d'); o.drawImage(img, 0, 0, cols, rows);
    const px = o.getImageData(0, 0, cols, rows).data;
    const cw = w / 1.44, ox = w * (22 / 144), oy = h * (30 / 146), s = cw / cols;
    for (let y = 0; y < rows; y++) for (let xx = 0; xx < cols; xx++) {
      const j = (y * cols + xx) * 4;
      if (px[j + 3] < 140) continue;
      x.fillStyle = `rgb(${px[j]},${px[j + 1]},${px[j + 2]})`;
      x.beginPath(); x.arc(ox + xx * s + s / 2, oy + y * s + s / 2, s * 0.42, 0, Math.PI * 2); x.fill();
    }
  }
}

export function initHero() {
  const svg = $('#hxRing'), specs = $('#hxSpecs');
  if (svg && specs) buildRing(svg, specs);
  const box = $('#hxCar');
  const cloud = new CarCloud(box, $('#carCanvas'), box.dataset.src);
  const ready = cloud.init();
  return {
    intro: () => ready.then(() => cloud.intro()),
    image: cloud.image,
    setScroll: (p) => cloud.setScroll(p),
  };
}
