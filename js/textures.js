// Procedural textures (no external assets).
import * as THREE from 'three';

// deterministic PRNG
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// value noise 2D tileable
function makeNoise(size, rnd) {
  const g = new Float32Array(size * size);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const s = (x) => x * x * (3 - 2 * x);
  return (x, y, period = size) => {
    const P = Math.min(size, Math.max(1, Math.round(period)));
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const x0 = ((xi % P) + P) % P, y0 = ((yi % P) + P) % P;
    const x1 = (x0 + 1) % P, y1 = (y0 + 1) % P;
    const a = g[y0 * size + x0], b = g[y0 * size + x1], c = g[y1 * size + x0], d = g[y1 * size + x1];
    const u = s(xf), v = s(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function dataTex(data, w, h, repeat = true, linear = true) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = t.minFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

// R: ice crack cells (voronoi cell value), G: "tech" horizontal glitch bands, B: low-freq slope noise
export function makeCrackTexture(size = 512) {
  const rnd = mulberry32(7);
  const N = 48;
  const pts = [];
  for (let i = 0; i < N; i++) pts.push([rnd(), rnd(), rnd()]);
  const n1 = makeNoise(8, mulberry32(3));
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    // tech bands: random per row-band
    const band = Math.floor((y / size) * 64);
    const bandRnd = mulberry32(band * 31 + 5)();
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      let d1 = 9, d2 = 9, val = 0;
      for (let i = 0; i < N; i++) {
        let dx = Math.abs(u - pts[i][0]); dx = Math.min(dx, 1 - dx);
        let dy = Math.abs(v - pts[i][1]); dy = Math.min(dy, 1 - dy);
        const d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; val = pts[i][2]; } else if (d < d2) d2 = d;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      const crack = Math.min(1, edge * 18);
      const r = val * 0.85 + (1 - crack) * 0.15;
      const seg = Math.floor(u * (4 + bandRnd * 12));
      const g = (mulberry32(band * 97 + seg * 13)() * 0.7 + 0.15);
      const b = n1(u * 8, v * 8) * 0.7 + n1(u * 16, v * 16) * 0.3;
      const o = (y * size + x) * 4;
      data[o] = r * 255; data[o + 1] = g * 255; data[o + 2] = b * 255; data[o + 3] = 255;
    }
  }
  return dataTex(data, size, size);
}

export function makeBlueNoise(size = 128) {
  const rnd = mulberry32(11);
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size * 4; i++) data[i] = rnd() * 255;
  return dataTex(data, size, size, true, false);
}

// tileable fbm grey texture (snow detail / smoke)
export function makeFbmTexture(size = 256, seed = 1, octaves = 5, base = 4) {
  const n = makeNoise(base * Math.pow(2, octaves), mulberry32(seed));
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, amp = 0.5, f = base, norm = 0;
    for (let o = 0; o < octaves; o++) { v += n((x / size) * f, (y / size) * f, f) * amp; norm += amp; amp *= 0.5; f *= 2; }
    v /= norm;
    const k = (y * size + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = v * 255; data[k + 3] = 255;
  }
  return dataTex(data, size, size);
}

// soft round sprite with noisy edge (smoke puffs, bokeh)
export function makeSmokeTexture(size = 128, seed = 2) {
  const n = makeNoise(16, mulberry32(seed));
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size - 0.5, v = y / size - 0.5;
    const r = Math.sqrt(u * u + v * v) * 2;
    const nn = n(x / 8, y / 8) * 0.6 + n(x / 4, y / 4) * 0.4;
    const a = Math.max(0, 1 - r) ** 1.6 * (0.55 + 0.45 * nn);
    const k = (y * size + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = a * 255;
  }
  const t = dataTex(data, size, size, false);
  return t;
}

export function makeDotTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size - 0.5, v = (y + 0.5) / size - 0.5;
    const r = Math.sqrt(u * u + v * v) * 2;
    const a = Math.max(0, 1 - r);
    const k = (y * size + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = Math.pow(a, 2.2) * 255;
  }
  return dataTex(data, size, size, false);
}

// Canvas text texture (for in-3D text: cylinder band, blurry background words)
export function makeTextTexture(lines, { width = 2048, height = 256, font = '500 120px "IBM Plex Mono", monospace', color = '#ffffff', align = 'left', bg = null, letter = 0 } = {}) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, width, height); }
  g.fillStyle = color; g.font = font; g.textBaseline = 'middle'; g.textAlign = align;
  if ('letterSpacing' in g && letter) g.letterSpacing = letter + 'px';
  const lh = height / lines.length;
  lines.forEach((l, i) => g.fillText(l, align === 'center' ? width / 2 : align === 'right' ? width - 10 : 10, lh * (i + 0.5)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
