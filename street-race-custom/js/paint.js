// Repaints the real photo of the purple BMW M2 pixel by pixel.
// A mask (R = paint, G = headlight DRL) says where the body paint and the light signature are;
// each pixel keeps its original light & reflections and only the colour is swapped.

const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

export class Painter {
  async init(photo, mask) {
    const [img, m] = await Promise.all([load(photo), load(mask)]);
    this.w = img.naturalWidth; this.h = img.naturalHeight;
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0); this.src = x.getImageData(0, 0, this.w, this.h);
    x.clearRect(0, 0, this.w, this.h); x.drawImage(m, 0, 0, this.w, this.h); const md = x.getImageData(0, 0, this.w, this.h).data;
    const n = this.w * this.h, s = this.src.data;
    this.mp = new Float32Array(n); this.md = new Float32Array(n); this.L = new Float32Array(n); this.flake = new Float32Array(n);
    let sum = 0, wsum = 0;
    for (let i = 0; i < n; i++) {
      const r = s[i * 4] / 255, g = s[i * 4 + 1] / 255, b = s[i * 4 + 2] / 255;
      // value (max channel) tracks paint brightness better than luma for saturated purple
      const L = Math.max(r, g, b) * 0.75 + (0.2126 * r + 0.7152 * g + 0.0722 * b) * 0.25;
      this.L[i] = L;
      this.mp[i] = md[i * 4] / 255; this.md[i] = md[i * 4 + 1] / 255;
      sum += L * this.mp[i]; wsum += this.mp[i];
      this.flake[i] = Math.random() - 0.5;
    }
    this.Lm = sum / Math.max(1, wsum);
    return this;
  }

  /** paint: {hex, finish:'gloss'|'metal'|'matte'|'chameleon', original:bool}; drl: {hex, original:bool} */
  render(target, paint, drl) {
    const { w, h, L, mp, md, flake, Lm } = this;
    const s = this.src.data;
    const out = new ImageData(w, h);
    const o = out.data;
    const T = paint.original ? null : hexToRgb(paint.hex);
    const D = drl.original ? null : hexToRgb(drl.hex);
    const fin = paint.finish;
    let baseHue = 280;
    if (T) { const mx = Math.max(...T), mn = Math.min(...T), d = mx - mn;
      if (d > 0.05) baseHue = (mx === T[0] ? ((T[1] - T[2]) / d) % 6 : mx === T[1] ? (T[2] - T[0]) / d + 2 : (T[0] - T[1]) / d + 4) * 60;
      baseHue = (baseHue + 360) % 360; }
    // bright colours: compress the brightest reflections so they don't burn out
    const lumTarget = T ? 0.2126 * T[0] + 0.7152 * T[1] + 0.0722 * T[2] : 0;
    const comp = 1 - lumTarget * 0.55;
    for (let i = 0, p = 0; i < w * h; i++, p += 4) {
      let r = s[p] / 255, g = s[p + 1] / 255, b = s[p + 2] / 255;
      const m = mp[i];
      if (T && m > 0.003) {
        let k = L[i] / Lm; // relative shading of the original paint
        const hl = smooth(0.6, 0.97, L[i]); // specular highlights
        let cr, cg, cb, spec = 0.85;
        if (fin === 'matte') { k = 1 + (k - 1) * 0.42; spec = 0.18; }
        else if (fin === 'metal') { k = Math.pow(k, 1.22) * (1 + flake[i] * 0.22); spec = 0.75; }
        if (k > 1) k = 1 + (k - 1) * comp;
        if (fin === 'chameleon') {
          // flip-flop: hue drifts with the angle of the panel (approximated by shading + position)
          const shift = Math.max(-1, Math.min(1, k - 1)) * 38 + ((i % w) / w - 0.5) * 70 + (Math.floor(i / w) / h - 0.6) * 50;
          [cr, cg, cb] = hslToRgb((baseHue + shift + 720) % 360, 0.78, 0.46);
        } else { cr = T[0]; cg = T[1]; cb = T[2]; }
        const lumT = 0.2126 * cr + 0.7152 * cg + 0.0722 * cb;
        // dark colours need a lift so reflections stay readable, light colours need less gain
        const gain = lumT < 0.12 ? 1.15 : lumT > 0.75 ? 0.92 : 1;
        let nr = cr * k * gain + (lumT < 0.12 ? 0.04 * k : 0);
        let ng = cg * k * gain + (lumT < 0.12 ? 0.04 * k : 0);
        let nb = cb * k * gain + (lumT < 0.12 ? 0.05 * k : 0);
        if (fin === 'matte') { const avg = (nr + ng + nb) / 3; nr = nr * 0.88 + avg * 0.12; ng = ng * 0.88 + avg * 0.12; nb = nb * 0.88 + avg * 0.12; }
        const hw = hl * spec;
        const sr = fin === 'metal' ? 0.6 + cr * 0.4 : 1, sg = fin === 'metal' ? 0.6 + cg * 0.4 : 1, sb = fin === 'metal' ? 0.6 + cb * 0.4 : 1;
        nr = nr + (sr - nr) * hw; ng = ng + (sg - ng) * hw; nb = nb + (sb - nb) * hw;
        r = r + (clamp(nr) - r) * m; g = g + (clamp(ng) - g) * m; b = b + (clamp(nb) - b) * m;
      }
      const d = md[i];
      if (D && d > 0.003) {
        const Lp = L[i];
        const core = smooth(0.82, 1, Lp);
        let nr = D[0] * (0.35 + Lp * 1.1), ng = D[1] * (0.35 + Lp * 1.1), nb = D[2] * (0.35 + Lp * 1.1);
        nr += (1 - nr) * core * 0.7; ng += (1 - ng) * core * 0.7; nb += (1 - nb) * core * 0.7;
        r = r + (clamp(nr) - r) * d; g = g + (clamp(ng) - g) * d; b = b + (clamp(nb) - b) * d;
      }
      o[p] = r * 255; o[p + 1] = g * 255; o[p + 2] = b * 255; o[p + 3] = 255;
    }
    target.width = w; target.height = h;
    target.getContext('2d').putImageData(out, 0, 0);
  }
}
