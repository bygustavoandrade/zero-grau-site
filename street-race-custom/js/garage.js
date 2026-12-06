// Portfolio: a 911 GT3 RS (992) built in code with three.js and turned with the mouse/finger.
// The body is lofted from cross-sections whose sizes come from the reference photos
// (length 4.57 m, width 1.90 m, height 1.32 m, wheelbase 2.46 m). Front = +x, up = +y.
import * as THREE from '../vendor/three/three.module.js';

const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

/* ---------- body profile (keys from rear x=-2.32 to front x=2.28) ---------- */
function curve(keys) {
  const n = keys.length;
  return (x) => {
    if (x <= keys[0][0]) return keys[0][1];
    if (x >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (keys[i + 1][0] < x) i++;
    const p0 = keys[Math.max(i - 1, 0)][1], p1 = keys[i][1], p2 = keys[i + 1][1], p3 = keys[Math.min(i + 2, n - 1)][1];
    const t = (x - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  };
}
const X0 = -2.32, X1 = 2.28;
const HW = curve([[-2.32, 0.84], [-2.15, 0.9], [-1.7, 0.958], [-1.2, 0.975], [-0.7, 0.95], [-0.2, 0.915], [0.5, 0.905], [1.0, 0.915], [1.25, 0.925], [1.6, 0.91], [2.0, 0.86], [2.28, 0.74]]);
const MID = curve([[-2.32, 0.9], [-2.2, 0.98], [-1.9, 1.0], [-1.5, 1.04], [-1.0, 1.16], [-0.55, 1.27], [-0.2, 1.315], [0.2, 1.305], [0.45, 1.21], [0.75, 1.02], [0.95, 0.87], [1.2, 0.81], [1.6, 0.72], [1.95, 0.62], [2.15, 0.55], [2.28, 0.47]]);
const BELT = curve([[-2.32, 0.9], [-2.2, 0.97], [-1.9, 0.99], [-1.4, 1.0], [-1.0, 0.98], [-0.5, 0.95], [0.0, 0.94], [0.5, 0.93], [0.9, 0.9], [1.25, 0.9], [1.6, 0.885], [1.9, 0.84], [2.1, 0.72], [2.28, 0.52]]);
const CW = curve([[-2.32, 0.45], [-1.9, 0.45], [-1.45, 0.5], [-1.0, 0.58], [-0.5, 0.62], [0.2, 0.64], [0.6, 0.66], [0.95, 0.62], [1.3, 0.44], [1.8, 0.4], [2.28, 0.42]]);
const SH = curve([[-2.32, 0.85], [-1.6, 0.8], [-1.0, 0.8], [-0.4, 0.86], [0.5, 0.88], [0.95, 0.84], [1.3, 0.76], [2.0, 0.74], [2.28, 0.78]]);
const SILL = curve([[-2.32, 0.32], [-2.1, 0.24], [-1.8, 0.17], [1.9, 0.13], [2.28, 0.2]]);
const AXLE_F = 1.25, AXLE_R = -1.21, WHEEL_R = 0.35, ARCH_R = 0.405;
const T = 60, S1 = 8, S2 = 26;

function topY(u, p) {
  const c = p.mid - 0.035 * Math.min(1, (u / p.cw) ** 2);
  if (u <= p.cw) return c;
  if (u <= p.sh) return lerp(p.mid - 0.035, p.belt, ease((u - p.cw) / (p.sh - p.cw)));
  return p.belt - 0.035 * ((u - p.sh) / (0.97 - p.sh)) ** 2;
}

/** Right half of the cross-section at x: [{z, y, u, region}], top centre → side → bottom centre. */
function section(x) {
  const p = { hw: HW(x), mid: MID(x), belt: BELT(x), cw: CW(x), sh: SH(x), sill: SILL(x) };
  let arch = p.sill;
  for (const ax of [AXLE_F, AXLE_R]) {
    const dx = x - ax;
    if (Math.abs(dx) < ARCH_R) arch = Math.max(arch, 0.35 + Math.sqrt(ARCH_R * ARCH_R - dx * dx));
  }
  const bOuter = Math.min(arch, p.belt - 0.12);
  const pts = [];
  for (let k = 0; k <= T; k++) { const u = (0.97 * k) / T; pts.push({ z: u * p.hw, y: topY(u, p), u, region: 'top' }); }
  const yb = p.belt - 0.035;
  for (let s = 1; s <= S1; s++) { const th = (s / S1) * Math.PI / 2; pts.push({ z: p.hw * (0.97 + 0.03 * Math.sin(th)), y: yb - 0.07 * (1 - Math.cos(th)), u: 0.98, region: 'side' }); }
  for (let s = 1; s <= S2; s++) { const t = s / S2; pts.push({ z: p.hw * (1 - 0.06 * t * t), y: lerp(yb - 0.07, bOuter, t), u: 1, region: 'side' }); }
  for (const [f, y] of [[0.8, p.sill + 0.02], [0.5, p.sill], [0.25, p.sill], [0, p.sill]]) pts.push({ z: p.hw * f, y, u: f, region: 'bottom' });
  // round the nose and the tail
  let sz = 1, sy = 1, cy = 0;
  if (x > 2.04) { const e = clamp((x - 2.04) / (X1 - 2.04)); sz = Math.sqrt(1 - e * e * 0.97); sy = Math.sqrt(1 - e * e * 0.9); cy = 0.42; }
  if (x < -2.12) { const e = clamp((-2.12 - x) / (-2.12 - X0)); sz = Math.sqrt(1 - e * e * 0.96); sy = Math.sqrt(1 - e * e * 0.85); cy = 0.62; }
  if (sz < 1 || sy < 1) for (const q of pts) { q.z *= sz; q.y = cy + (q.y - cy) * sy; }
  return { pts, p };
}

/* ---------- paint map ---------- */
const C = (hex) => new THREE.Color(hex);
const PAINT = C('#d8dce1'), BLACK = C('#0a0b0d'), CARBON = C('#18191c'), GLASS = C('#010102'), TAIL = C('#2a0204');
function shade(x, y, u, region, p) {
  if (region === 'bottom') return { c: BLACK };
  if (region === 'top') {
    if (x > 0.33 && x < 0.93 && u < p.cw + 0.04 && y > p.belt + 0.02) return { c: GLASS };                         // windscreen
    if (x > -0.85 && x < 0.78 && u > p.cw + 0.05 && u < p.sh - 0.03 && y > p.belt + 0.05) return { c: GLASS };    // side windows
    if (x > -1.42 && x < -0.6 && u < p.cw - 0.03) return { c: GLASS };                                            // rear window
    if (x > 1.32 && x < 1.78 && u > 0.12 && u < 0.42) return { c: BLACK };                                        // bonnet vents
    if (x > 0.95 && x < 1.32 && u > 0.86) return { c: BLACK };                                                    // fender louvres
  }
  if (x < -2.08 && y > 0.885 && y < 0.905) return { c: TAIL, g: [3.2, 0.12, 0.1] };                               // light bar
  if (x > 2.02 && y > 0.41 && y < 0.435 && u > 0.6) return { c: PAINT, g: [2.4, 2.4, 2.4] };                       // front DRL
  if (x > 1.9 && y < 0.4) return { c: BLACK };                                                                     // front intake
  if (region === 'side' && x > -0.93 && x < -0.78 && y > 0.6 && y < 0.82) return { c: BLACK };                   // side intake
  if (x < -2.0 && y < 0.4) return { c: BLACK };                                                                    // diffuser
  if (y < 0.23) return { c: CARBON };                                                                              // side skirts
  return { c: PAINT };
}

function buildBody() {
  const NX = 320;
  const rings = [];
  for (let j = 0; j <= NX; j++) {
    const x = lerp(X0, X1, j / NX);
    const { pts, p } = section(x);
    const ring = [];
    pts.forEach((q) => ring.push({ x, ...q, p }));
    for (let i = pts.length - 2; i >= 1; i--) { const q = pts[i]; ring.push({ x, ...q, z: -q.z, p }); }
    rings.push(ring);
  }
  const M = rings[0].length;
  const pos = new Float32Array(rings.length * M * 3), col = new Float32Array(rings.length * M * 3), glow = new Float32Array(rings.length * M * 3);
  rings.forEach((ring, j) => ring.forEach((q, i) => {
    const k = (j * M + i) * 3;
    pos[k] = q.x; pos[k + 1] = q.y; pos[k + 2] = q.z;
    const s = shade(q.x, q.y, q.u, q.region, q.p);
    col[k] = s.c.r; col[k + 1] = s.c.g; col[k + 2] = s.c.b;
    if (s.g) { glow[k] = s.g[0]; glow[k + 1] = s.g[1]; glow[k + 2] = s.g[2]; }
  }));
  const idx = [];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < M; i++) {
    const a = j * M + i, b = (j + 1) * M + i, c = (j + 1) * M + ((i + 1) % M), d = j * M + ((i + 1) % M);
    idx.push(a, d, c, a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec3 aGlow;\nvarying vec3 vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = 'varying vec3 vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
  };
  return new THREE.Mesh(g, m);
}

/** z of the body side at (x, y) — used to lay the livery on the door. */
function sideZ(x, y) {
  const { pts } = section(x);
  for (let i = T + 1; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return lerp(a.z, b.z, (y - a.y) / (b.y - a.y));
  }
  return HW(x);
}
function surfaceY(x, u) { const { p } = section(x); return topY(u, p); }

/* ---------- parts ---------- */
const MAT = {
  rubber: new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.92 }),
  rim: new THREE.MeshPhysicalMaterial({ color: 0xb3121f, metalness: 0.55, roughness: 0.32, clearcoat: 0.6 }),
  disc: new THREE.MeshStandardMaterial({ color: 0x55585e, metalness: 0.8, roughness: 0.4 }),
  caliper: new THREE.MeshStandardMaterial({ color: 0xe8b400, roughness: 0.4 }),
  carbon: new THREE.MeshPhysicalMaterial({ color: 0x111214, metalness: 0.3, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
  paint: new THREE.MeshPhysicalMaterial({ color: PAINT, metalness: 0.25, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06 }),
  lens: new THREE.MeshPhysicalMaterial({ color: 0x0c0e12, metalness: 0.1, roughness: 0.05, clearcoat: 1 }),
  led: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.6 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x6b6f76, metalness: 0.9, roughness: 0.3 }),
};

function wheel(width) {
  const g = new THREE.Group();
  const prof = [];
  const r = WHEEL_R, w = width / 2, rr = 0.045;
  prof.push(new THREE.Vector2(0.245, -w));
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); prof.push(new THREE.Vector2(r - rr + Math.cos(a) * rr, -w + rr + Math.sin(a) * rr)); }
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); prof.push(new THREE.Vector2(r - rr + Math.cos(a) * rr, w - rr + Math.sin(a) * rr)); }
  prof.push(new THREE.Vector2(0.245, w));
  const tyre = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), MAT.rubber);
  tyre.rotation.x = Math.PI / 2;
  g.add(tyre);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, width * 0.9, 40, 1, true), MAT.rim);
  barrel.rotation.x = Math.PI / 2;
  g.add(barrel);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.243, 0.012, 8, 48), MAT.rim);
  lip.position.z = w - 0.01;
  g.add(lip);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.03, 36), MAT.disc);
  disc.rotation.x = Math.PI / 2; disc.position.z = w - 0.14;
  g.add(disc);
  const cal = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 16, 1.1), MAT.caliper);
  cal.position.z = w - 0.1; cal.rotation.z = 0.35;
  g.add(cal);
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.026, 0.035), MAT.rim);
    const a = (i / 10) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.135, Math.sin(a) * 0.135, w - 0.055);
    s.rotation.z = a;
    s.rotation.y = -0.18;
    g.add(s);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 16), MAT.carbon);
  hub.rotation.x = Math.PI / 2; hub.position.z = w - 0.035;
  g.add(hub);
  return g;
}

function headlight() {
  const g = new THREE.Group();
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.135, 32, 16), MAT.lens);
  lens.scale.set(0.55, 1, 1.05);
  g.add(lens);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 8, 40), MAT.led);
  ring.rotation.y = Math.PI / 2; ring.position.x = 0.058;
  g.add(ring);
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), MAT.led);
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    d.position.set(0.06, Math.sin(a) * 0.04, Math.cos(a) * 0.04);
    g.add(d);
  }
  return g;
}

function wing() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(0.12, 0.06, 0.34, 0.05, 0.52, -0.015); s.lineTo(0.52, -0.03); s.bezierCurveTo(0.34, 0.0, 0.12, -0.02, 0, -0.03); s.closePath();
  const plane = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.76, bevelEnabled: false, curveSegments: 16 }), MAT.carbon);
  plane.geometry.translate(0, 0, -0.88);
  plane.rotation.y = Math.PI;            // leading edge forward
  plane.rotation.z = 0.06;
  plane.position.set(-1.8, 1.36, 0);
  g.add(plane);
  for (const z of [-0.9, 0.9]) {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.012), MAT.carbon);
    ep.position.set(-2.06, 1.33, z);
    g.add(ep);
  }
  for (const z of [-0.3, 0.3]) {
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.02), MAT.carbon);
    neck.position.set(-1.83, 1.17, z); neck.rotation.z = 0.5;
    g.add(neck);
  }
  return g;
}

function mirror(side) {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), MAT.paint);
  head.scale.set(1.05, 0.62, 0.85);
  head.position.set(0, 0.05, 0.13 * side);
  g.add(head);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.14), MAT.carbon);
  arm.position.set(0.01, 0.0, 0.05 * side);
  g.add(arm);
  return g;
}

async function livery(side) {
  try { await document.fonts.load('italic 900 120px Saira'); } catch { /* fallback font */ }
  const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#c8102e'; x.fillRect(0, 22, 1536, 84);
  x.font = 'italic 900 118px Saira, Arial Black, sans-serif';
  x.textBaseline = 'middle';
  x.lineWidth = 9; x.strokeStyle = '#ffffff'; x.lineJoin = 'round';
  x.strokeText('GT3 RS', 620, 66);
  x.fillStyle = '#c8102e'; x.fillText('GT3 RS', 620, 66);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const xa = -0.62, xb = 0.64, y0 = 0.36, y1 = 0.48, N = 48;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x0 = lerp(xa, xb, t);
    for (const [y, v] of [[y0, 0], [y1, 1]]) {
      pos.push(x0, y, side * (sideZ(x0, y) + 0.004));
      uv.push(side > 0 ? t : 1 - t, v);
    }
  }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
}

function shadow() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const x = cv.getContext('2d');
  const gr = x.createRadialGradient(256, 128, 10, 256, 128, 250);
  gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.save(); x.scale(1, 0.62); x.fillRect(0, 0, 512, 420); x.restore();
  const tex = new THREE.CanvasTexture(cv);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.9), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002;
  return m;
}

function studio(renderer) {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 24), new THREE.MeshBasicMaterial({ color: 0x141518, side: THREE.BackSide }));
  env.add(room);
  const panel = (w, h, color, k, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); env.add(m);
  };
  panel(14, 5, 0xffffff, 2.2, [0, 5.8, 0], [Math.PI / 2, 0, 0]);          // big softbox above
  panel(2, 8, 0xffffff, 1.6, [-11, 2, 3], [0, Math.PI / 2, 0]);          // side strips
  panel(2, 8, 0xffffff, 1.3, [11, 2, -3], [0, -Math.PI / 2, 0]);
  panel(10, 1.2, 0xb8e62a, 0.9, [0, 1.2, -11.5], [0, 0, 0]);              // lime accent behind
  panel(10, 2.5, 0xffffff, 0.8, [0, 2.5, 11.5], [0, Math.PI, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.035).texture;
  pm.dispose();
  return tex;
}


/** The car built in code (used when no .glb model is set on the stage). */
function buildProceduralParts(car, onReady) {
  car.add(buildBody());
  for (const side of [1, -1]) {
    for (const [ax, wd] of [[AXLE_F, 0.29], [AXLE_R, 0.34]]) {
      const w = wheel(wd);
      w.position.set(ax, WHEEL_R, side * (HW(ax) - 0.12));
      if (side < 0) w.rotation.y = Math.PI;
      car.add(w);
    }
    const hl = headlight();
    const hx = 1.92, hu = 0.86;
    hl.position.set(hx, surfaceY(hx, hu) - 0.02, side * hu * HW(hx));
    hl.rotation.z = 0.5;
    hl.scale.setScalar(1.1);
    car.add(hl);
    const mr = mirror(side);
    mr.position.set(0.72, BELT(0.72) + 0.03, side * HW(0.72) * 0.96);
    car.add(mr);
    livery(side).then((m) => { car.add(m); onReady(); });
  }
  car.add(wing());
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.012), MAT.carbon);
  fin.position.set(-1.25, MID(-1.25) + 0.02, 0); fin.rotation.z = -0.38;
  car.add(fin);
  for (const z of [-0.055, 0.055]) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 20, 1, true), MAT.steel);
    ex.rotation.z = Math.PI / 2; ex.position.set(-2.25, 0.33, z);
    car.add(ex);
  }
  const split = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.018, 1.5), MAT.carbon);
  split.position.set(2.05, 0.13, 0);
  car.add(split);
}

/* ---------- viewer ---------- */
export function initGarage() {
  const stage = $('#garageStage'), canvas = $('#garageCanvas');
  if (!stage || !canvas) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { stage.classList.add('no-gl'); return; }
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe8ff, 0.8); rim.position.set(-4, 3, -5); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xe6ebf2, 0x0b0b0c, 0.5));

  const car = new THREE.Group();
  car.add(shadow());
  scene.add(car);
  const model = stage.dataset.model;
  if (model) {
    // real 3D model (.glb) — scaled to the car's true length, wheels on the floor
    import('../vendor/three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(model)).then((gltf) => {
      const obj = gltf.scene;
      const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
      const along = size.x >= size.z ? 'x' : 'z';
      if (along === 'z') obj.rotation.y = -Math.PI / 2;
      obj.updateMatrixWorld(true);
      const b2 = new THREE.Box3().setFromObject(obj), s2 = b2.getSize(new THREE.Vector3()), c2 = b2.getCenter(new THREE.Vector3());
      const k = 4.57 / s2.x;
      obj.scale.multiplyScalar(k);
      obj.position.set(-c2.x * k, -b2.min.y * k, -c2.z * k);
      if (stage.dataset.flip === '1') { const g = new THREE.Group(); g.add(obj); g.rotation.y = Math.PI; car.add(g); } else car.add(obj);
      dirty = true;
    }).catch(() => buildProcedural(car));
  } else queueMicrotask(() => buildProcedural(car));
  car.position.x = 0.02;


  /* camera fit */
  const target = new THREE.Vector3(0, 0.6, 0);
  let dist = 10;
  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const vt = Math.tan((camera.fov * Math.PI) / 360), ht = vt * camera.aspect;
    dist = Math.max(2.75 / ht, 1.55 / vt) * 1.02;
    camera.updateProjectionMatrix();
    dirty = true;
  }

  /* interaction */
  function buildProcedural(c) { buildProceduralParts(c, () => { dirty = true; }); dirty = true; }
  const VIEWS = { '34f': -2.3, lado: 0, frente: -Math.PI / 2, tras: Math.PI / 2, '34t': 2.3 };
  let yaw = VIEWS['34f'], vel = 0, pitch = 0.17, pitchT = 0.17, tween = null, dragging = false, lastX = 0, lastY = 0, idleAt = performance.now(), dirty = true, visible = false;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; tween = null; lastX = e.clientX; lastY = e.clientY; vel = 0;
    canvas.setPointerCapture(e.pointerId); stage.classList.add('grabbing', 'used');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    vel = dx * 0.0085; yaw += vel;
    if (e.pointerType === 'mouse') pitchT = clamp(pitchT + dy * 0.004, 0.02, 0.62);
    dirty = true;
  });
  const up = () => { dragging = false; idleAt = performance.now(); stage.classList.remove('grabbing'); };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  stage.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    let to = VIEWS[b.dataset.view];
    const two = Math.PI * 2;
    to = yaw + ((((to - yaw) % two) + two * 1.5) % two) - Math.PI;
    tween = { from: yaw, to, t0: performance.now(), dur: 900 };
    vel = 0; pitchT = b.dataset.view === 'lado' ? 0.06 : 0.17; idleAt = performance.now() + 4000;
    stage.querySelectorAll('[data-view]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    stage.classList.add('used');
  }));

  new ResizeObserver(fit).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }, { threshold: 0.05 }).observe(stage);
  fit();

  let raf = 0, last = performance.now();
  function loop() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (tween) {
      const t = clamp((now - tween.t0) / tween.dur);
      yaw = lerp(tween.from, tween.to, 1 - Math.pow(1 - t, 3));
      if (t >= 1) tween = null;
      dirty = true;
    } else if (!dragging) {
      if (Math.abs(vel) > 0.0004) { yaw += vel; vel *= 0.94; dirty = true; }
      else if (!reduce && now - idleAt > 3500) { yaw += dt * 0.22; dirty = true; }
    }
    pitch += (pitchT - pitch) * 0.12;
    if (Math.abs(pitchT - pitch) > 0.0005) dirty = true;
    if (dirty) {
      car.rotation.y = yaw;
      camera.position.set(0, target.y + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
      camera.lookAt(target);
      renderer.render(scene, camera);
      dirty = false;
    }
    loop();
  }
  loop();
}
