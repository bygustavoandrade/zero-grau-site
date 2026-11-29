// PRODUTOS — floating ice crystals with an air-conditioner inside each (reference: portfolio "cubes" scene).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { ScrollScene, Screen, Pointer } from '../core.js';
import { Clock, clamp, lerpFPS, fit, tween, smoothstep } from '../anim.js';
import { makeFbmTexture, makeTextTexture, makeDotTexture, mulberry32 } from '../textures.js';

export const PRODUCTS = [
  {
    code: 'PRODUTO_ZG_01', brand: 'LG', name: 'LG Dual Inverter AI ARTCOOL', short: 'LG ARTCOOL', btu: '12.000 BTUs', category: 'INVERTER', temp: -2,
    image: 'assets/products/lg-artcool.png', w: 1.42,
    summary: 'Ar-condicionado split LG Dual Inverter AI ARTCOOL de 12.000 BTUs, só frio, 220V. Painel espelhado com acabamento premium e compressor Dual Inverter, que ajusta a potência ao ambiente para refrigerar com rapidez, silêncio e economia de energia. Ideal para quartos e salas de até 20 m².',
    specs: ['Capacidade: 12.000 BTUs', 'Ciclo: só frio', 'Tensão: 220V', 'Tecnologia: Dual Inverter com AI', 'Acabamento: painel espelhado ARTCOOL', 'Produto novo, com nota fiscal e garantia do fabricante'],
  },
  {
    code: 'PRODUTO_ZG_02', brand: 'Midea', name: 'Midea Split Cassete Inverter Connect 4 Vias', short: 'Midea Cassete 4 Vias', btu: '60.000 BTUs', category: 'INVERTER', temp: -6,
    image: 'assets/products/midea-cassete.png', w: 1.3,
    summary: 'Split Cassete Midea Inverter Connect de 60.000 BTUs, só frio, 220V. Embutido no forro, distribui o ar em 4 vias para climatizar de forma uniforme ambientes amplos como lojas, escritórios, clínicas e restaurantes, com controle pelo app Connect.',
    specs: ['Capacidade: 60.000 BTUs', 'Ciclo: só frio', 'Tensão: 220V', 'Tecnologia: Inverter', 'Distribuição de ar em 4 vias', 'Conectividade: Midea Connect (Wi-Fi)', 'Produto novo, com nota fiscal e garantia do fabricante'],
  },
  {
    code: 'PRODUTO_ZG_03', brand: 'Carrier', name: 'Carrier Piso-Teto Xperi', short: 'Carrier Piso-Teto', btu: '70.000 BTUs', category: 'ON/OFF', temp: -9,
    image: 'assets/products/carrier-pisoteto.png', w: 1.45, extra: { image: 'assets/products/carrier-condensadora.png', w: 0.62, x: 0.42, y: 0.42, z: -0.32 },
    summary: 'Ar-condicionado Piso-Teto Carrier Xperi de 70.000 BTUs, cor branca, tecnologia On/Off. Pode ser instalado no piso ou no teto e entrega grande capacidade de refrigeração para galpões, igrejas, academias, salões e restaurantes.',
    specs: ['Capacidade: 70.000 BTUs', 'Tecnologia: On/Off', 'Cor: branco', 'Instalação: piso ou teto', 'Unidade condensadora com serpentina em cobre', 'Produto novo, com nota fiscal e garantia do fabricante'],
  },
  {
    code: 'PRODUTO_ZG_04', brand: 'Midea', name: 'Midea Xtreme Save Connect Black Edition', short: 'Midea Black Edition', btu: '18.000 BTUs', category: 'INVERTER', temp: -4,
    image: 'assets/products/midea-black.png', w: 1.4,
    summary: 'Split Hi-Wall Inverter Midea Xtreme Save Connect Black Edition de 18.000 BTUs, quente e frio, gás R-32, 220V. Acabamento preto brilhante, display de temperatura e Wi-Fi integrado para controlar pelo celular. Ótimo para salas e ambientes de até 30 m².',
    specs: ['Capacidade: 18.000 BTUs', 'Ciclo: quente e frio', 'Gás refrigerante: R-32', 'Tensão: 220V', 'Tecnologia: Inverter (Xtreme Save)', 'Conectividade: Wi-Fi (Midea Connect)', 'Produto novo, com nota fiscal e garantia do fabricante'],
  },
];

const OFFSET = -5.75;

// ---- real-looking ice chunk: noisy rounded body cleaved by random planes (broken flat faces) ----
function hash3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function vnoise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0,0,0), c(1,0,0), u), L(c(0,1,0), c(1,1,0), u), v), L(L(c(0,0,1), c(1,0,1), u), L(c(0,1,1), c(1,1,1), u), v), w);
}
function fbm3(x, y, z, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vnoise3(x * f, y * f, z * f) * a; a *= 0.5; f *= 2.03; } return s; }

function iceChunkGeometry(seed, detail = 12) {
  // broken block of ice (reference: chipped, angular columns with a rubble-like bottom)
  const rnd = mulberry32(seed);
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const pos = g.attributes.position, v = new THREE.Vector3(), d = new THREE.Vector3();
  const off = [rnd() * 50, rnd() * 50, rnd() * 50];
  const A = 0.74 + rnd() * 0.08, B = 1.5 + rnd() * 0.15, C = 0.6 + rnd() * 0.08; // column proportions
  const tilt = (rnd() - 0.5) * 0.35;
  const planes = [];
  for (let k = 0; k < 16; k++) {
    const n = new THREE.Vector3(rnd() - 0.5, (rnd() - 0.5) * 0.9, rnd() - 0.5).normalize();
    planes.push({ n, d: 0.5 + rnd() * 0.3, chip: 0.02 + rnd() * 0.05 });
  }
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    // superellipsoid (p = 5): a rounded rectangular block instead of an egg
    const P = 5;
    const k = Math.pow(Math.pow(Math.abs(d.x / A), P) + Math.pow(Math.abs(d.y / B), P) + Math.pow(Math.abs(d.z / C), P), -1 / P);
    v.copy(d).multiplyScalar(k);
    // large-scale irregularity + chipped, jagged edges
    const big = fbm3(v.x * 1.3 + off[0], v.y * 1.3 + off[1], v.z * 1.3 + off[2]) - 0.5;
    const jag = fbm3(v.x * 9 + off[1], v.y * 9 + off[2], v.z * 9, 3) - 0.5;
    v.multiplyScalar(1 + big * 0.28 + jag * 0.07);
    // cleaved faces (flat broken planes with small chips along them)
    planes.forEach((pl) => {
      const dd = v.dot(pl.n) / B;
      if (dd > pl.d) v.addScaledVector(pl.n, -(dd - pl.d) * B * 0.97 + jag * pl.chip);
    });
    // rubble at the bottom
    const bottom = Math.max(0, -(v.y + B * 0.62));
    if (bottom > 0) v.addScaledVector(d, (fbm3(v.x * 6, v.y * 6, v.z * 6 + off[0], 3) - 0.45) * 0.35 * Math.min(1, bottom * 3));
    // slight lean, like a broken shard
    v.x += v.y * tilt;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g = g.toNonIndexed();
  // cylindrical UVs so surface maps (striations / frost) actually show
  const P2 = g.attributes.position, uv = new Float32Array(P2.count * 2);
  for (let i = 0; i < P2.count; i += 3) {
    let us = [];
    for (let j = 0; j < 3; j++) us.push(Math.atan2(P2.getZ(i + j), P2.getX(i + j)) / (Math.PI * 2) + 0.5);
    const mx = Math.max(...us), mn = Math.min(...us);
    if (mx - mn > 0.5) us = us.map((u) => (u < 0.5 ? u + 1 : u)); // seam fix per triangle
    for (let j = 0; j < 3; j++) { uv[(i + j) * 2] = us[j] * 2; uv[(i + j) * 2 + 1] = P2.getY(i + j) * 0.45 + 0.5; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals(); // faceted shading
  return g;
}

// surface maps: vertical striations + pitted frost patches (roughness) and their relief (normal map)
function makeFrostMaps(size = 512, seed = 5) {
  const rough = new Uint8Array(size * size * 4), nrm = new Uint8Array(size * size * 4), hgt = new Float32Array(size * size);
  const tor = (x, y, fx, fy, o = 4) => {
    const a = (x / size) * Math.PI * 2, b = (y / size) * Math.PI * 2;
    return fbm3(Math.cos(a) * fx + seed, Math.sin(a) * fx + Math.cos(b) * fy, Math.sin(b) * fy + seed * 2, o);
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const streak = tor(x, y, 14, 0.8, 3);           // vertical grain
    const big = tor(x, y, 1.6, 1.6);
    const pits = tor(x, y, 22, 22, 2);
    hgt[y * size + x] = streak * 0.6 + big * 0.32 + pits * 0.08;
    const patch = Math.min(1, Math.max(0, (big - 0.5) / 0.14));
    const r = 0.06 + patch * 0.75 * (0.6 + pits * 0.4) + streak * 0.08;
    const k = (y * size + x) * 4; rough[k] = rough[k + 1] = rough[k + 2] = Math.min(255, r * 255); rough[k + 3] = 255;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const h = (xx, yy) => hgt[((yy + size) % size) * size + ((xx + size) % size)];
    const dx = (h(x + 1, y) - h(x - 1, y)) * 9, dy = (h(x, y + 1) - h(x, y - 1)) * 9;
    const l = Math.hypot(dx, dy, 1);
    const k = (y * size + x) * 4;
    nrm[k] = (-dx / l * 0.5 + 0.5) * 255; nrm[k + 1] = (-dy / l * 0.5 + 0.5) * 255; nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[k + 3] = 255;
  }
  const mk = (data) => { const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  return { rough: mk(rough), normal: mk(nrm) };
}

// physical ice: deep blue-grey faces, bright edges, rainbow dispersion, frosty patches
const FROST_N = 14;
function iceMaterial(maps) {
  const frost = { value: Array.from({ length: FROST_N }, () => new THREE.Vector4(0, 0, 0, 0)) };
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#f1f4f8', metalness: 0, roughness: 0.6, roughnessMap: maps.rough,
    normalMap: maps.normal, normalScale: new THREE.Vector2(0.55, 0.55),
    transmission: 1, thickness: 0.6, ior: 1.17, dispersion: 3,
    attenuationColor: new THREE.Color('#c3ccd9'), attenuationDistance: 3.2,
    specularIntensity: 0.9, specularColor: new THREE.Color('#ffffff'), envMapIntensity: 1.1,
    clearcoat: 0.35, clearcoatRoughness: 0.2,
  });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat frosted = smoothstep(0.25, 0.6, roughnessFactor);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.55, 0.6, 0.68) * frosted * 0.1;');
  };
  mat.customProgramCacheKey = () => 'zg-ice2';
  return { mat, frost };
}

// hover effect (reference): a fine white triangle mesh lights up on the surface where the pointer passes, then fades
function frostWire(geo, frost) {
  const wire = new THREE.WireframeGeometry(geo);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uFrost: frost },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position*1.004,1.0); }',
    fragmentShader: [
      'uniform vec4 uFrost[' + FROST_N + ']; varying vec3 vP;',
      'void main(){ float f = 0.0;',
      '  for (int i = 0; i < ' + FROST_N + '; i++) f += uFrost[i].w * smoothstep(0.42, 0.0, distance(vP, uFrost[i].xyz));',
      '  f = clamp(f, 0.0, 1.0); if (f < 0.01) discard;',
      '  gl_FragColor = vec4(vec3(1.0), f * 0.45); }',
    ].join('\n'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  return new THREE.LineSegments(wire, mat);
}

// Product photo (background removed) turned into a thin 3D slab inside the crystal:
// stacked alpha-tested layers give it thickness, back layers are darker, the front is cool-graded to match the site.
const texLoader = new THREE.TextureLoader();
function photoSlab(src, width, renderer) {
  const g = new THREE.Group();
  const tex = texLoader.load(src, (t) => {
    const asp = t.image.width / t.image.height;
    g.children.forEach((m) => m.scale.set(width, width / asp, 1));
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const LAYERS = 9, DEPTH = 0.11;
  for (let i = 0; i < LAYERS; i++) {
    const k = i / (LAYERS - 1); // 0 = back, 1 = front
    const mat = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: tex }, uShade: { value: k }, uTime: { value: 0 }, uHover: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: [
        'uniform sampler2D tMap; uniform float uShade, uTime, uHover; varying vec2 vUv;',
        'void main(){',
        '  vec4 c = texture2D(tMap, vUv);',
        '  if (c.a < 0.5) discard;',
        '  vec3 col = c.rgb;',
        '  if (uShade < 0.999) {',
        '    col = mix(vec3(0.16,0.19,0.25), col*0.35, 0.35) * (0.55 + uShade*0.45);',
        '  } else {',
        '    float l = dot(col, vec3(0.299,0.587,0.114));',
        '    col = mix(col, vec3(l), 0.12);',
        '    col = mix(col, col*vec3(0.86,0.93,1.06), 0.6);',
        '    col += vec3(0.55,0.75,1.0) * pow(1.0 - vUv.y, 6.0) * 0.08;',
        '    float sweep = smoothstep(0.08, 0.0, abs(fract(vUv.x*0.6 - uTime*0.08) - 0.5));',
        '    col += vec3(0.8,0.9,1.0) * sweep * (0.06 + uHover*0.12);',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.position.z = (k - 1) * DEPTH;
    m.scale.set(width, width * 0.4, 1);
    g.add(m);
  }
  return g;
}

function blurredText(text, seed) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  x.filter = 'blur(9px)'; x.fillStyle = 'rgba(255,255,255,0.9)'; x.font = '500 120px "IBM Plex Mono", monospace'; x.textBaseline = 'middle';
  x.fillText(text, 20, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class ProductsScene extends ScrollScene {
  constructor({ renderer, quality = 1 }) {
    super({ height: PRODUCTS.length, fov: 45 });
    this.renderer = renderer; this.quality = quality;
    this.cubes = [];
    this.cameraZoom = { value: 0 };
    this.detailOpen = false;
    this.rig.basePosition.set(0, 0, 5); this.rig.baseTarget.set(0, 0, 0);
    this.rig.displacement.set(0.1, 0.05); this.rig.shake.setScalar(0.02); this.rig.shakeSpeed.setScalar(0.1);
    this.build();
  }
  build() {
    const s = this.scene;
    const pm = new THREE.PMREMGenerator(this.renderer);
    s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    s.environmentIntensity = 0.9;
    pm.dispose();
    s.add(new THREE.AmbientLight('#dfe7f3', 0.6));
    const key = new THREE.DirectionalLight('#ffffff', 1.0); key.position.set(3, 5, 4); s.add(key);
    const blue = new THREE.PointLight('#7fb2ff', 2.5, 6, 1.5); blue.position.set(-1.5, 0, 1.5); this.blueLight = blue; s.add(blue);

    // background: camera-attached gradient with drifting soft blobs
    this.bgU = { uTime: { value: 0 }, uProg: { value: 0 }, uHover: { value: 0 } };
    const bgMat = new THREE.ShaderMaterial({
      uniforms: this.bgU,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime, uProg, uHover; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=n(p)*a; p*=2.03; a*=0.5; } return s; }
        void main(){
          vec2 p = vUv * vec2(2.2, 1.4);
          float t = uTime * 0.02;
          // domain-warped smoke drifting slowly, shifted by scroll
          vec2 q = vec2(fbm(p + vec2(t, uProg * 0.6)), fbm(p + vec2(5.2, 1.3) - t));
          float smoke = fbm(p * 1.25 + q * 1.9 + vec2(0.0, uProg * 1.4));
          float wisps = fbm(p * 3.2 + q * 2.5 - t * 2.0);
          vec3 darkc = vec3(0.40, 0.42, 0.47), midc = vec3(0.50, 0.52, 0.565), lightc = vec3(0.60, 0.62, 0.66);
          vec3 c = mix(darkc, midc, smoothstep(0.2, 0.55, smoke));
          c = mix(c, lightc, smoothstep(0.5, 0.85, smoke) * 0.85);
          c += (wisps - 0.5) * 0.035;
          // soft vignette
          float vig = smoothstep(1.2, 0.3, length((vUv - 0.5) * vec2(1.5, 1.0)));
          c *= mix(0.86, 1.0, vig);
          // hovering the ice shades the room (reference behaviour)
          c *= mix(1.0, 0.72, uHover);
          c = mix(c, c * vec3(0.92, 0.94, 0.98), uHover * (1.0 - vig));
          gl_FragColor = vec4(c + (h(vUv * 1000.0 + uTime) - 0.5) * 0.008, 1.0);
        }`,
      depthWrite: false, fog: false,
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bgMat);
    bg.position.z = -30; bg.renderOrder = -10;
    this.bg = bg;
    this.camera.add(bg);
    s.add(this.camera);

    // blurred background words + crosses spread along the column
    const words = ['BTU 12.000', 'ZG/SPLIT', '-0°C', '2026', 'R-32', 'ECO MODE', 'FRIO 220V', '01 DEFI', 'COOL 18°'];
    const rnd = mulberry32(21);
    this.words = [];
    const colH = (PRODUCTS.length + 1) * OFFSET;
    words.forEach((w, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: blurredText(w, i), transparent: true, opacity: 0.12 + rnd() * 0.12, depthWrite: false, fog: false }));
      const side = i % 2 ? 1 : -1;
      m.position.set(side * (4.5 + rnd() * 4), colH * (i / words.length) + 2 - rnd(), -5 - rnd() * 6);
      this.words.push(m); s.add(m);
    });
    const NC = 260, cp = new Float32Array(NC * 3);
    for (let i = 0; i < NC; i++) { cp[i * 3] = (rnd() - 0.5) * 22; cp[i * 3 + 1] = 4 + rnd() * (colH - 8); cp[i * 3 + 2] = -3 - rnd() * 8; }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3));
    const cross = makeTextTexture(['+'], { width: 64, height: 64, font: '300 52px monospace', align: 'center' });
    const crossPts = new THREE.Points(cg, new THREE.PointsMaterial({ map: cross, size: 0.16, transparent: true, opacity: 0.35, depthWrite: false, color: '#ffffff' }));
    s.add(crossPts);

    // crystals
    const rough = makeFbmTexture(256, 31, 5, 3);
    const frostMaps = makeFrostMaps(this.quality > 0.6 ? 512 : 256, 7);
    PRODUCTS.forEach((p, i) => {
      const group = new THREE.Group();
      group.position.y = (1 + i) * OFFSET;
      const geo = iceChunkGeometry(100 + i * 17, this.quality > 0.6 ? 12 : 8);
      const { mat, frost } = iceMaterial(frostMaps);
      const crystal = new THREE.Mesh(geo, mat);
      crystal.scale.set(1.0, 0.82, 1.0);
      group.add(crystal);
      // finer mesh for the hover wireframe
      const wire = frostWire(iceChunkGeometry(100 + i * 17, this.quality > 0.6 ? 11 : 8), frost);
      crystal.add(wire);
      const inner = new THREE.Group();
      inner.add(photoSlab(p.image, p.w, this.renderer));
      if (p.extra) { const ex = photoSlab(p.extra.image, p.extra.w, this.renderer); ex.position.set(p.extra.x, p.extra.y, p.extra.z); inner.add(ex); }
      inner.position.y = 0.05;
      inner.scale.setScalar(0.78);
      group.add(inner);
      // plexus box
      const pts = [];
      for (let k = 0; k < 10; k++) pts.push(new THREE.Vector3((rnd() - 0.5) * 2.8, (rnd() - 0.5) * 3.0, (rnd() - 0.5) * 1.4));
      const lp = [];
      for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) if (pts[a].distanceTo(pts[b]) < 2.2 && rnd() < 0.55) lp.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z);
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const plexus = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }));
      const pg = new THREE.BufferGeometry().setFromPoints(pts);
      const pdots = new THREE.Points(pg, new THREE.PointsMaterial({ map: cross, size: 0.18, transparent: true, opacity: 0.8, depthWrite: false }));
      const plex = new THREE.Group(); plex.add(plexus, pdots); group.add(plex);
      s.add(group);
      const anchors = { title: new THREE.Vector3(-0.72, 1.42, 0), temp: new THREE.Vector3(0.92, 1.05, 0), explore: new THREE.Vector3(1.12, -0.62, 0), cat: new THREE.Vector3(2.0, 1.7, -0.5) };
      this.cubes.push({ data: p, group, crystal, inner, plex, anchors, frost, wire, reveal: 0, lastFrost: new THREE.Vector3(99, 99, 99), frostHead: 0, centeredProgress: (1 + i) / (PRODUCTS.length + 1), rot: rnd() * 6, hover: 0, extraRot: 1 });
    });
    this.raycaster = new THREE.Raycaster();
    this.hudState = [];
  }

  autoCenter(ctrl) {
    let best = Infinity, d = 0;
    this.cubes.forEach((c) => { const o = c.centeredProgress - this.progress; if (Math.abs(o) < best) { best = Math.abs(o); d = o; } });
    const r = d * (this.height + 1);
    if (Math.abs(r) < 0.005) return;
    ctrl.centerScroll(ctrl.scroll.y + r, clamp(Math.abs(r) * 6, 1.6, 2.4));
  }

  closestIndex() {
    let best = Infinity, idx = 0;
    this.cubes.forEach((c, i) => { const o = Math.abs(c.centeredProgress - this.progress); if (o < best) { best = o; idx = i; } });
    return idx;
  }

  pick() {
    this.raycaster.setFromCamera({ x: Pointer.nx, y: Pointer.ny }, this.camera);
    const hits = this.raycaster.intersectObjects(this.cubes.map((c) => c.crystal), false);
    if (!hits.length) return -1;
    const idx = this.cubes.findIndex((c) => c.crystal === hits[0].object);
    this._hitLocal = hits[0].object.worldToLocal(hits[0].point.clone());
    return idx;
  }

  // product page: the ice dissolves away and the unit comes forward, sharp, with nothing in front of it
  openDetail(i = this.closestIndex()) {
    this.detailIdx = i;
    tween(this.cameraZoom, { value: -1.2 }, { duration: 1.25, ease: 'power3.inOut' });
    this.cubes.forEach((c) => tween(c, { extraRot: 0 }, { duration: 1, ease: 'power1.in' }));
    tween(this.cubes[i], { reveal: 1 }, { duration: 1.3, ease: 'power2.inOut' });
    tween(this.rig, { touchAmount: 0.35 }, { duration: 1.25 });
  }
  closeDetail() {
    tween(this.cameraZoom, { value: 0 }, { duration: 1.45, ease: 'power3.out' });
    this.cubes.forEach((c) => tween(c, { reveal: 0 }, { duration: 1.2, ease: 'power2.inOut' }));
    this.cubes.forEach((c) => tween(c, { extraRot: 1 }, { duration: 1.45, ease: 'power2.out' }));
    tween(this.rig, { touchAmount: 1 }, { duration: 1.45 });
  }

  update(dt, velocity = 0) {
    const t = Clock.time;
    const off = (this.cubes.length + 1) * OFFSET * this.progress;
    this.rig.basePosition.set(0, off, 5 + this.cameraZoom.value);
    this.rig.baseTarget.set(0, off, 0);
    this.camera.fov = 45 - 5 * Math.abs(velocity);
    this.camera.zoom = Math.min(1, Screen.aspect * 1.25);
    this.camera.updateProjectionMatrix();
    this.rig.update();
    // keep the bg plane filling the view
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 30 / this.camera.zoom;
    this.bg.scale.set(h * this.camera.aspect * 1.1, h * 1.1, 1);
    this.bgU.uTime.value = t; this.bgU.uProg.value = this.progress;

    const hoverIdx = this.detailOpen ? -1 : (Pointer.moved ? this.pick() : -1);
    this.hoverIdx = hoverIdx;
    // mouse frost: drop a frost point where the pointer crosses the ice, every point fades out over ~2.5 s
    this.cubes.forEach((c, i) => {
      const F = c.frost.value;
      for (let k = 0; k < F.length; k++) F[k].w = Math.max(0, F[k].w - dt * 0.4);
      if (i === hoverIdx && this._hitLocal && this._hitLocal.distanceTo(c.lastFrost) > 0.12) {
        F[c.frostHead].set(this._hitLocal.x, this._hitLocal.y, this._hitLocal.z, 1);
        c.frostHead = (c.frostHead + 1) % F.length;
        c.lastFrost.copy(this._hitLocal);
      }
    });
    const hv = this.cubes.reduce((m, c) => Math.max(m, c.hover), 0);
    this.bgU.uHover.value = hv;
    this.hudState = this.cubes.map((c, i) => {
      const dist = (c.centeredProgress - this.progress) * (this.height + 1); // screens away from center
      c.hover = lerpFPS(c.hover, hoverIdx === i ? 1 : 0, 0.08);
      c.rot += dt * (0.12 + c.hover * 0.25) * c.extraRot;
      c.group.rotation.y = c.rot + dist * 1.2 * c.extraRot + Pointer.sx * 0.25;
      c.group.rotation.x = Pointer.sy * -0.12 + dist * 0.25;
      c.group.rotation.z = Math.sin(t * 0.3 + i) * 0.05;
      c.inner.rotation.y = -c.group.rotation.y + Math.sin(t * 0.45 + i) * 0.38 + Pointer.sx * 0.25;
      c.inner.rotation.x = -c.group.rotation.x * 0.8 + Math.sin(t * 0.3 + i * 2) * 0.06;
      // product page reveal
      const r = c.reveal;
      if (r > 0.001) {
        const m = c.crystal.material;
        if (!m.transparent) { m.transparent = true; m.needsUpdate = true; }
        m.opacity = 1 - r;
        c.crystal.scale.set(1.0, 0.82, 1.0).multiplyScalar(1 + r * 0.9);
        c.crystal.visible = r < 0.985;
        c.plex.visible = r < 0.5;
        const wide = Screen.w > 900;
        // sits left of the info panel on desktop, above it on phones; follows the mouse in 3D
        c.inner.position.set(wide ? -0.62 * r : 0, 0.05 + (wide ? 0 : 0.55 * r), 1.1 * r);
        c.inner.scale.setScalar(0.78 + r * (wide ? 0.42 : 0.18));
        c.inner.rotation.y = THREE.MathUtils.lerp(c.inner.rotation.y, -c.group.rotation.y + Pointer.sx * 0.55 + Math.sin(t * 0.5) * 0.08, r);
        c.inner.rotation.x = THREE.MathUtils.lerp(c.inner.rotation.x, -c.group.rotation.x - Pointer.sy * 0.3, r);
      } else if (c.crystal.material.transparent) {
        c.crystal.material.transparent = false; c.crystal.material.opacity = 1; c.crystal.material.needsUpdate = true;
        c.crystal.scale.set(1.0, 0.82, 1.0); c.crystal.visible = true; c.plex.visible = true;
        c.inner.position.set(0, 0.05, 0); c.inner.scale.setScalar(0.78);
      }
      c.inner.traverse((m) => { if (m.material && m.material.uniforms && m.material.uniforms.uTime) { m.material.uniforms.uTime.value = t; m.material.uniforms.uHover.value = c.hover; } });
      c.plex.rotation.y = -c.rot * 0.6;
      c.plex.children[0].material.opacity = 0.25 + c.hover * 0.35;
      c.group.updateMatrixWorld();
      const proj = (v) => { const w = v.clone().applyMatrix4(c.group.matrixWorld); w.y -= 0; const p = w.project(this.camera); return { x: (p.x * 0.5 + 0.5) * Screen.w, y: (-p.y * 0.5 + 0.5) * Screen.h }; };
      // anchors ignore group rotation so the HUD stays readable
      const base = c.group.position;
      const pa = (a) => { const w = new THREE.Vector3(base.x + a.x, base.y + a.y, base.z + a.z).project(this.camera); return { x: (w.x * 0.5 + 0.5) * Screen.w, y: (-w.y * 0.5 + 0.5) * Screen.h }; };
      return {
        i, dist, title: pa(c.anchors.title), temp: pa(c.anchors.temp), cat: pa(c.anchors.cat), explore: pa(c.anchors.explore), center: pa(new THREE.Vector3()),
        visible: Math.abs(dist) < 0.42 && this.visible && !this.detailOpen, hover: c.hover,
        tempValue: (c.data.temp + Math.sin(t * 0.7 + i) * 0.6 + Math.sin(t * 2.3 + i) * 0.15).toFixed(2),
      };
    });
    this.words.forEach((w, i) => { w.position.x += Math.sin(t * 0.2 + i) * 0.0015; });
  }
}
