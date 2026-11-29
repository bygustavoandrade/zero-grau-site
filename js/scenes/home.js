// HOME — snowy landscape with an air-conditioner condenser built from ice blocks.
// Motion contract: spec.md › HOME (intro timeline + scroll camera timeline from the reference).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ScrollScene, Screen, Pointer, pxScale } from '../core.js';
import { Timeline, Player, Clock, lerpFPS, fit, clamp, smoothstep } from '../anim.js';
import { makeFbmTexture, makeSmokeTexture, makeDotTexture, makeTextTexture, mulberry32 } from '../textures.js';

const BLUE = new THREE.Color('#3d8bff');
const ICE_GLOW = new THREE.Color('#cfe3ff');
// Block colours. To go back to the previous all-ice look, set WOOD_COLOR = ICE_COLOR.
const ICE_COLOR = '#c3c9d3';
const WOOD_COLOR = '#8b5e3c'; // base (runners) in wood — previous value: '#c3c9d3'

// ---------------- terrain height ----------------
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; a *= 0.5; f *= 2.03; } return s; }
function ridged(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1); s += n * n * a; a *= 0.5; f *= 2.1; } return s; }
export function heightAt(x, z) {
  const r = Math.sqrt(x * x + z * z);
  let h = -2.6 * (1 - Math.exp(-((r / 10) ** 2)));              // mound under the unit
  h += (fbm(x * 0.12 + 3, z * 0.12 + 7) - 0.5) * 3.0 * smoothstep(4.5, 12, r); // rolling snow
  h += (fbm(x * 0.5, z * 0.5, 4) - 0.5) * 0.6 * smoothstep(4.0, 7, r);        // small bumps
  const m = smoothstep(20, 60, r);
  h += (fbm(x * 0.022 + 11, z * 0.022 + 5, 4) * 0.7 + ridged(x * 0.03 + 4, z * 0.03 + 9, 3) * 0.3) * 30 * m;            // mountains
  h += -3 * smoothstep(12, 24, r) * (1 - m);                     // valley before mountains
  if (r < 5.2) h = h * smoothstep(3.6, 5.2, r);                  // flat pad under the unit
  return h;
}

// ---------------- AC condenser made of ice blocks ----------------
function buildUnit() {
  const W = 3.4, H = 2.3, D = 1.5, T = 0.34, GAP = 0.035, BASE = 0.22;
  const blocks = []; // {pos, quat, size, normal, seed}
  const add = (pos, quat, size, normal) => blocks.push({ pos, quat, size, normal: normal.clone(), seed: Math.random() });
  const fan = { cx: -0.42, cy: BASE + 1.17, rIn: 0.74, rOut: 1.06 };

  // bricks on a face: running bond. u along width, v along height.
  function face(center, uDir, vDir, n, wu, hv, rows, cols, skip) {
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(uDir, vDir, n));
    const bh = hv / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? 0.5 : 0;
      const n2 = cols + (off ? 1 : 0);
      const bw = wu / cols;
      for (let c = 0; c < n2; c++) {
        let u0 = (c - off) * bw, u1 = u0 + bw;
        u0 = Math.max(0, u0); u1 = Math.min(wu, u1);
        if (u1 - u0 < 0.12) continue;
        const uc = (u0 + u1) / 2 - wu / 2, vc = (r + 0.5) * bh - hv / 2;
        if (skip && skip(uc, vc, u1 - u0, bh)) continue;
        const p = center.clone().addScaledVector(uDir, uc).addScaledVector(vDir, vc).addScaledVector(n, -T / 2);
        add(p, q, new THREE.Vector3(u1 - u0 - GAP, bh - GAP, T), n);
      }
    }
  }
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const cy = BASE + H / 2;
  // front (+z) with fan opening
  const fanSkip = (uc, vc, w, h) => {
    const x = uc, y = vc + cy;
    const dx = Math.max(Math.abs(x - fan.cx) - w / 2, 0), dy = Math.max(Math.abs(y - fan.cy) - h / 2, 0);
    return Math.sqrt(dx * dx + dy * dy) < fan.rOut + 0.02;
  };
  face(new THREE.Vector3(0, cy, D / 2), X, Y, Z, W, H, 7, 6, fanSkip);
  // ice plate behind the front bricks so the glowing core only leaks through the seams
  blocks.plate = { pos: new THREE.Vector3(0, cy, D / 2 - T - 0.02), size: new THREE.Vector3(W - 0.12, H - 0.08, 0.04) };
  // back (-z)
  face(new THREE.Vector3(0, cy, -D / 2), X.clone().negate(), Y, Z.clone().negate(), W, H, 7, 5);
  // sides
  face(new THREE.Vector3(-W / 2, cy, 0), Z, Y, X.clone().negate(), D - 2 * T, H, 7, 2);
  face(new THREE.Vector3(W / 2, cy, 0), Z.clone().negate(), Y, X, D - 2 * T, H, 7, 2);
  // top
  face(new THREE.Vector3(0, BASE + H, 0), X, Z.clone().negate(), Y, W, D, 3, 4);
  // ring around the fan
  const ringN = 14;
  for (let i = 0; i < ringN; i++) {
    const a = (i / ringN) * Math.PI * 2;
    const rm = (fan.rIn + fan.rOut) / 2;
    const p = new THREE.Vector3(fan.cx + Math.cos(a) * rm, fan.cy + Math.sin(a) * rm, D / 2 - 0.15);
    const q = new THREE.Quaternion().setFromAxisAngle(Z, a + Math.PI / 2);
    const len = (2 * Math.PI * rm) / ringN - GAP * 1.5;
    add(p, q, new THREE.Vector3(len, fan.rOut - fan.rIn, 0.36), Z);
  }
  // runners (feet)
  [-0.48, 0.48].forEach((z) => { add(new THREE.Vector3(0, BASE / 2 - 0.02, z), new THREE.Quaternion(), new THREE.Vector3(W * 0.92, BASE - 0.02, 0.32), new THREE.Vector3(0, -0.2, Math.sign(z))); blocks[blocks.length - 1].wood = true; });

  return { blocks, W, H, D, T, BASE, fan };
}

function blockShader(mat, uniforms) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float aGlow; attribute float aSeed; varying float vGlow; varying float vSeed; varying vec3 vLocal; varying float vWorldY;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlow = aGlow; vSeed = aSeed; vLocal = position;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvWorldY = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).y;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uMat; uniform vec3 uGlowColor; uniform vec3 uEdgeColor; varying float vGlow; varying float vSeed; varying vec3 vLocal; varying float vWorldY;
        float h31(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float n3(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
          return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('void main() {', `void main() {
        float dn = n3(vLocal*5.0 + vSeed*13.0)*0.35 + vSeed*0.35 + vWorldY*0.12;
        float th = uMat*1.25 - 0.05;
        if (dn > th) discard;
        float dEdge = smoothstep(th-0.07, th, dn);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0,0.0,1.0))), 2.0);
        totalEmissiveRadiance += uGlowColor * vGlow * (0.6 + rim*1.2) + uEdgeColor * dEdge * 1.2;`);
  };
  mat.customProgramCacheKey = () => 'zg-blocks';
}

// lines shader with bottom-up reveal + alpha
function revealLineMaterial(color, uniforms, { yMin = 0, yMax = 3 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uReveal: uniforms.uReveal, uAlpha: uniforms.uAlpha, uColor: { value: new THREE.Color(color) }, uYMin: { value: yMin }, uYMax: { value: yMax } },
    vertexShader: `varying float vY; void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vY = wp.y; gl_Position = projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform float uReveal, uAlpha, uYMin, uYMax; uniform vec3 uColor; varying float vY;
      void main(){ float t = (vY-uYMin)/(uYMax-uYMin); float a = smoothstep(uReveal+0.02, uReveal-0.02, t) * uAlpha; if (a<0.003) discard; gl_FragColor = vec4(uColor*1.6, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export class HomeScene extends ScrollScene {
  constructor({ quality = 1 } = {}) {
    super({ height: 2.35, fov: 30 });
    this.quality = quality;
    this.initialScrollAutocenter = 0.495;
    this.finalScrollAutocenter = 0.495;
    this.introPosition = new THREE.Vector3(-14, 21, 14);
    this.introTarget = new THREE.Vector3(0, 0.5, 0);
    this.introWeight = { value: 0 };
    this.timelinePosition = new THREE.Vector3(-13.25, 2.5, 13.25);
    this.timelineTarget = new THREE.Vector3(0, 1, 0);
    this.U = {
      uMat: { value: 0 }, uGlowColor: { value: ICE_GLOW.clone().multiplyScalar(1.0) }, uEdgeColor: { value: new THREE.Color('#dff0ff') },
      uReveal: { value: 0 }, uAlpha: { value: 1 },
      cageReveal: { value: 0 }, cageAlpha: { value: 0 },
      terrainReveal: { value: 0 }, terrainAlpha: { value: 0 }, skyProgress: { value: 0 },
      snowAlpha: { value: 0 }, smokeAlpha: { value: 0 }, particlesProgress: { value: 0 }, particlesAlpha: { value: 0 },
      fanGlow: { value: 0 },
    };
    this.labels = [];
    this.build();
    this.buildIntro();
    this.buildScrollTimeline();
  }

  build() {
    const s = this.scene;
    const rig = this.rig;
    rig.displacement.set(0.07, 0.025);
    rig.shake.setScalar(0.01); rig.shakeSpeed.setScalar(0.5);
    this.bgColor = new THREE.Color('#b9bec8');
    s.fog = new THREE.FogExp2(this.bgColor.clone(), 0.0075);

    // sky
    const skyMat = new THREE.ShaderMaterial({
      uniforms: { uTop: { value: new THREE.Color('#7f8899') }, uHorizon: { value: new THREE.Color('#c7ccd5') }, uBlue: { value: new THREE.Color('#8ea6cc') }, uProgress: this.U.skyProgress, uFlat: { value: new THREE.Color('#a2a7b2') } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: `uniform vec3 uTop, uHorizon, uBlue, uFlat; uniform float uProgress; varying vec3 vDir;
        void main(){ float h = clamp(vDir.y, -0.2, 1.0); vec3 c = mix(uHorizon, uTop, smoothstep(0.0, 0.6, h));
          c = mix(c, uBlue, smoothstep(0.15, 0.9, h)*0.35);
          gl_FragColor = vec4(mix(uFlat, c, uProgress), 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat);
    sky.renderOrder = -10; sky.frustumCulled = false;
    s.add(sky);

    // lights
    s.add(new THREE.HemisphereLight('#e6ecf5', '#4f5665', 0.8));
    const sun = new THREE.DirectionalLight('#ffffff', 2.3);
    sun.position.set(-11, 9, 5);
    s.add(sun);
    if (this.quality > 0.6) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 45 });
      sun.shadow.bias = -0.0008; sun.shadow.radius = 4;
    }
    const fill = new THREE.PointLight('#9cc4ff', 6, 9, 1.6);
    fill.position.set(-0.7, 2.2, 4.4); fill.distance = 14;
    s.add(fill);
    this.fill = fill;

    // terrain
    const seg = this.quality > 0.6 ? 170 : 110;
    const g = new THREE.PlaneGeometry(260, 260, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    const col = new Float32Array(pos.count * 3);
    const snow = new THREE.Color('#b4bac5'), rock = new THREE.Color('#4a505c'), tmp = new THREE.Color();
    const nrm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const slope = 1 - nrm.getY(i);
      const k = smoothstep(0.08, 0.45, slope) * (0.5 + 0.5 * vnoise(pos.getX(i) * 0.3, pos.getZ(i) * 0.3));
      tmp.copy(snow).lerp(rock, k).multiplyScalar(0.82 + 0.3 * fbm(pos.getX(i) * 0.05 + 9, pos.getZ(i) * 0.05, 4));
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const bump = makeFbmTexture(256, 4, 5, 4);
    bump.repeat.set(110, 110);
    const tMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, bumpMap: bump, bumpScale: 4.5 });
    tMat.onBeforeCompile = (sh) => {
      sh.uniforms.uReveal = this.U.terrainReveal; sh.uniforms.uTAlpha = this.U.terrainAlpha;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix*vec4(transformed,1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uReveal, uTAlpha; varying vec3 vW;')
        .replace('void main() {', `void main() {
          float rr = length(vW.xz) + sin(atan(vW.z, vW.x)*9.0)*0.8 + sin(vW.x*0.7)*0.6;
          if (rr > uReveal || uTAlpha < 0.5) discard;
          float edge = smoothstep(uReveal-1.8, uReveal, rr);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.75,0.88,1.0) * edge * 0.5;');
    };
    const terrain = new THREE.Mesh(g, tMat);
    terrain.receiveShadow = true;
    s.add(terrain);

    // condenser unit
    const unit = buildUnit();
    this.unit = unit;
    const group = new THREE.Group();
    group.rotation.y = -0.2;
    group.scale.setScalar(1.45);
    this.unitGroup = group;
    s.add(group);
    const N = unit.blocks.length;
    const box = new RoundedBoxGeometry(1, 1, 1, 3, 0.11);
    const blockTex = makeFbmTexture(128, 9, 4, 4);
    const bMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, metalness: 0, bumpMap: blockTex, bumpScale: 3, emissive: '#000000' });
    blockShader(bMat, { uMat: this.U.uMat, uGlowColor: this.U.uGlowColor, uEdgeColor: this.U.uEdgeColor });
    const inst = new THREE.InstancedMesh(box, bMat, N);
    inst.castShadow = true; inst.receiveShadow = true;
    const aGlow = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    const aSeed = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    unit.blocks.forEach((b, i) => { aSeed.setX(i, b.seed); });
    const ice = new THREE.Color(ICE_COLOR), wood = new THREE.Color(WOOD_COLOR);
    unit.blocks.forEach((b, i) => inst.setColorAt(i, b.wood ? wood : ice));
    inst.instanceColor.needsUpdate = true;
    box.setAttribute('aGlow', aGlow); box.setAttribute('aSeed', aSeed);
    this.inst = inst; this.aGlow = aGlow;
    group.add(inst);
    unit.blocks.forEach((b) => { b.disp = 0; b.vel = 0; b.axis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); b.label = String(Math.floor(10 + Math.random() * 89)); });

    // glowing core (light leaking between blocks)
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#9aa3b1', roughness: 0.8, bumpMap: blockTex, bumpScale: 2 }));
    plate.position.copy(unit.blocks.plate.pos); plate.scale.copy(unit.blocks.plate.size);
    this.plate = plate; plate.visible = false; group.add(plate);
    const core = new THREE.Mesh(new THREE.BoxGeometry(unit.W - 0.25, unit.H - 0.2, unit.D - 0.25),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#e6f0ff').multiplyScalar(1.25), toneMapped: false }));
    core.position.y = unit.BASE + unit.H / 2;
    this.core = core; core.visible = false;
    group.add(core);
    // fan recess + blue cold glow + blades
    const recess = new THREE.Mesh(new THREE.CircleGeometry(unit.fan.rIn + 0.05, 48),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#3d8bff').multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0 }));
    recess.position.set(unit.fan.cx, unit.fan.cy, unit.D / 2 - 0.36);
    group.add(recess);
    this.recess = recess;
    const fan = new THREE.Group();
    fan.position.set(unit.fan.cx, unit.fan.cy, unit.D / 2 - 0.24);
    const bladeMat = new THREE.MeshStandardMaterial({ color: '#dfe4ec', roughness: 0.7, bumpMap: blockTex, bumpScale: 2 });
    for (let i = 0; i < 5; i++) {
      const bl = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.62, 0.06, 2, 0.03), bladeMat);
      const a = (i / 5) * Math.PI * 2;
      bl.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
      bl.rotation.z = a - Math.PI / 2; bl.rotation.y = 0.45;
      fan.add(bl);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.16, 24), bladeMat);
    hub.rotation.x = Math.PI / 2; fan.add(hub);
    // grill bars
    const grillMat = new THREE.MeshStandardMaterial({ color: '#cfd6e0', roughness: 0.6 });
    for (let i = -3; i <= 3; i++) {
      const len = 2 * Math.sqrt(Math.max(0, (unit.fan.rIn + 0.02) ** 2 - (i * 0.2) ** 2));
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.025), grillMat);
      bar.position.set(0, i * 0.2, 0.12); fan.add(bar);
    }
    fan.visible = false;
    this.fan = fan; group.add(fan);
    // blue display "0°"
    const dispTex = makeTextTexture(['0°C'], { width: 256, height: 128, font: '600 84px "IBM Plex Mono", monospace', color: '#ffffff', align: 'center' });
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: dispTex, color: new THREE.Color('#5aa2ff').multiplyScalar(2.4), transparent: true, toneMapped: false, opacity: 0 }));
    disp.position.set(1.08, unit.BASE + unit.H - 0.45, unit.D / 2 + 0.005);
    group.add(disp); this.display = disp;

    // hit box for pointer
    this.hit = new THREE.Mesh(new THREE.BoxGeometry(unit.W + 0.6, unit.H + 0.6, unit.D + 0.6), new THREE.MeshBasicMaterial({ visible: false }));
    this.hit.position.y = unit.BASE + unit.H / 2;
    group.add(this.hit);

    // outline (block edges) + cage
    const edgePos = [];
    const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3();
    unit.blocks.forEach((b) => {
      m4.compose(b.pos, b.quat, b.size);
      const pa = e.attributes.position;
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m4); edgePos.push(v.x, v.y, v.z); }
    });
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(edgePos, 3));
    this.outline = new THREE.LineSegments(eg, revealLineMaterial('#ffffff', { uReveal: this.U.uReveal, uAlpha: this.U.uAlpha }, { yMin: -0.1, yMax: unit.H + 0.4 }));
    group.add(this.outline);
    const cageG = new THREE.WireframeGeometry(new THREE.BoxGeometry(unit.W + 0.9, unit.H + 0.9, unit.D + 0.9, 6, 4, 3));
    this.cage = new THREE.LineSegments(cageG, revealLineMaterial('#e8f1ff', { uReveal: this.U.cageReveal, uAlpha: this.U.cageAlpha }, { yMin: -0.5, yMax: unit.H + 0.5 }));
    this.cage.position.y = unit.BASE + unit.H / 2 - 0.2;
    group.add(this.cage);

    // intro plexus particles
    const NP = 150, rnd = mulberry32(3);
    this.pStart = []; this.pEnd = [];
    for (let i = 0; i < NP; i++) {
      const th = rnd() * Math.PI * 2, ph = Math.acos(rnd() * 2 - 1), r = 6 + rnd() * 10;
      this.pStart.push(new THREE.Vector3(Math.sin(ph) * Math.cos(th) * r, 1.2 + Math.cos(ph) * r * 0.6, Math.sin(ph) * Math.sin(th) * r));
      const r2 = 2.2 + rnd() * 1.6;
      this.pEnd.push(new THREE.Vector3(Math.sin(ph) * Math.cos(th) * r2, 1.2 + Math.cos(ph) * r2 * 0.7, Math.sin(ph) * Math.sin(th) * r2));
    }
    const pairs = [];
    for (let i = 0; i < NP; i++) for (let j = i + 1; j < NP; j++) if (this.pEnd[i].distanceTo(this.pEnd[j]) < 1.0 && (i * 7 + j) % 3 === 0) pairs.push(i, j);
    this.pPairs = pairs;
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pairs.length * 3), 3));
    const dot = makeDotTexture();
    this.pPoints = new THREE.Points(pg, new THREE.PointsMaterial({ map: dot, size: 0.16, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.pLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#f2f7ff', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.pPoints.frustumCulled = this.pLines.frustumCulled = false;
    s.add(this.pPoints, this.pLines);

    // snow particles
    const NS = this.quality > 0.6 ? 2600 : 1200;
    const sp = new Float32Array(NS * 3), sr = new Float32Array(NS);
    for (let i = 0; i < NS; i++) { sp[i * 3] = (rnd() - 0.5) * 50; sp[i * 3 + 1] = rnd() * 24; sp[i * 3 + 2] = (rnd() - 0.5) * 50; sr[i] = rnd(); }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aR', new THREE.BufferAttribute(sr, 1));
    this.snowMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uAlpha: this.U.snowAlpha, tDot: { value: dot }, uPx: { value: 1 } },
      vertexShader: `attribute float aR; uniform float uTime, uPx; varying float vA;
        void main(){ vec3 p = position; float t = uTime*(0.6+aR*0.8);
          p.y = mod(p.y - t, 24.0) - 4.0; p.x = mod(p.x + t*1.3 + sin(t*0.7+aR*20.0)*0.6 + 25.0, 50.0) - 25.0; p.z += cos(t*0.5+aR*10.0)*0.5;
          vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
          gl_PointSize = (0.025 + aR*0.035) * uPx / -mv.z; vA = smoothstep(60.0, 4.0, -mv.z) * (0.4+aR*0.6); }`,
      fragmentShader: `uniform sampler2D tDot; uniform float uAlpha; varying float vA; void main(){ float a = texture2D(tDot, gl_PointCoord).a * vA * uAlpha; gl_FragColor = vec4(vec3(1.0), a); }`,
      transparent: true, depthWrite: false,
    });
    const snowPts = new THREE.Points(sg, this.snowMat); snowPts.frustumCulled = false;
    s.add(snowPts);

    // drifting smoke / ground mist
    const smokeTex = makeSmokeTexture(128, 5);
    this.smokes = [];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.SpriteMaterial({ map: smokeTex, color: '#eef1f6', transparent: true, opacity: 0, depthWrite: false, fog: true });
      const sp2 = new THREE.Sprite(m);
      const a = rnd() * Math.PI * 2, r = 3 + rnd() * 14;
      sp2.position.set(Math.cos(a) * r, heightAt(Math.cos(a) * r, Math.sin(a) * r) + 0.4 + rnd() * 1.4, Math.sin(a) * r);
      const sc = 4 + rnd() * 7; sp2.scale.set(sc, sc * 0.55, 1);
      sp2.userData = { base: sp2.position.clone(), sp: 0.1 + rnd() * 0.2, ph: rnd() * 10, op: 0.18 + rnd() * 0.25 };
      this.smokes.push(sp2); s.add(sp2);
    }
    // high cloud bank (visible when camera pulls back at the end)
    const cloudMat = new THREE.MeshBasicMaterial({ map: smokeTex, color: '#e9edf3', transparent: true, opacity: 0.0, depthWrite: false });
    this.clouds = [];
    for (let i = 0; i < 10; i++) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), cloudMat.clone());
      c.position.set(-20 + rnd() * 30, -2.5 + rnd() * 2, -10 + rnd() * 40);
      c.rotation.x = -Math.PI / 2 + 0.2; c.rotation.z = rnd() * 6;
      this.clouds.push(c); s.add(c);
    }

    this.raycaster = new THREE.Raycaster();
    this.hitPoint = new THREE.Vector3();
    this.hovering = 0;
  }

  buildIntro() {
    const U = this.U, tl = new Timeline();
    // values from spec.md › HOME (reference igloo intro), mapped to our objects
    tl.fromTo(this.rig, { touchAmount: 0 }, { touchAmount: 1 }, { duration: 5 }, 2);
    tl.fromTo(U.uReveal, { value: 0 }, { value: 1 }, { duration: 2.5, ease: 'power3.inOut' }, 0); // outline materialize
    tl.fromTo(U.uAlpha, { value: 1 }, { value: 0 }, { duration: 3, ease: 'inOut4' }, 2);
    tl.fromTo(U.cageReveal, { value: 0 }, { value: 1 }, { duration: 4, ease: 'sine.inOut' }, 0);
    tl.fromTo(U.cageAlpha, { value: 0 }, { value: 0.4 }, { duration: 0.1, ease: 'power2.inOut' }, 0);
    tl.fromTo(U.cageAlpha, { value: 0.4 }, { value: 0 }, { duration: 3, ease: 'power2.inOut' }, 2.1);
    tl.fromTo(U.uMat, { value: 0 }, { value: 1 }, { duration: 2.25, ease: 'igloo_ease_1' }, 1.1);
    tl.set(U.terrainAlpha, { value: 0 }, 0); tl.set(U.terrainAlpha, { value: 1 }, 2.1);
    tl.fromTo(U.terrainReveal, { value: 0 }, { value: 170 }, { duration: 7.5, ease: 'inOut1' }, 0.7);
    tl.fromTo(U.particlesProgress, { value: 0 }, { value: 1 }, { duration: 4, ease: 'sine.out' }, 0.5);
    tl.set(U.particlesAlpha, { value: 1 }, 0);
    tl.fromTo(U.particlesAlpha, { value: 1 }, { value: 0 }, { duration: 2, ease: 'linear' }, 1.75);
    tl.fromTo(U.smokeAlpha, { value: 0 }, { value: 1 }, { duration: 3, ease: 'power2.inOut' }, 2);
    tl.fromTo(U.snowAlpha, { value: 0 }, { value: 1 }, { duration: 4, ease: 'power2.inOut' }, 2);
    tl.fromTo(U.skyProgress, { value: 0 }, { value: 1 }, { duration: 3, ease: 'power2.inOut' }, 1.5);
    tl.fromTo(U.fanGlow, { value: 0 }, { value: 1 }, { duration: 1, ease: 'power2.inOut' }, 1);
    tl.call(() => this.onUIIntro && this.onUIIntro(), 4.5);
    tl.fromTo(this.introWeight, { value: 0 }, { value: 1 }, { duration: 5.5, ease: 'inOut1' }, 2);
    this.introTL = tl;
    this.introPlayer = new Player(tl);
    tl.seek(0);
  }
  playIntro() { return this.introPlayer.play(0); }
  skipIntro() { this.introTL.seek(this.introTL.duration); this.introPlayer.playing = false; }

  buildScrollTimeline() {
    const tp = this.timelinePosition, tt = this.timelineTarget;
    const tl = new Timeline();
    tl.fromTo(tp, { y: 2.5 + 9 }, { y: 2.5 }, { duration: 14, ease: 'power2.out' }, 0);
    tl.fromTo(tt, { y: 1 + 14 }, { y: 1 }, { duration: 14, ease: 'power2.out' }, 0);
    tl.fromTo(tp, { x: -13.25, z: 13.25 }, { x: -15.25, z: 23.25 }, { duration: 14, ease: 'power1.inOut' }, 7);
    this.timeline = tl;
  }

  update(dt) {
    const U = this.U, t = Clock.time;
    this.introPlayer.update(dt);
    this.timeline.progress(this.progress);
    this.rig.basePosition.lerpVectors(this.introPosition, this.timelinePosition, this.introWeight.value);
    this.rig.baseTarget.lerpVectors(this.introTarget, this.timelineTarget, this.introWeight.value);
    this.camera.zoom = Math.min(1, Screen.aspect * 1.25);
    this.camera.updateProjectionMatrix();
    this.rig.update();

    // visibility of intro-only pieces
    const matV = U.uMat.value;
    this.inst.visible = matV > 0.001;
    this.core.visible = matV > 0.35;
    this.plate.visible = matV > 0.6;
    this.fan.visible = matV > 0.5;
    this.recess.material.opacity = U.fanGlow.value * (0.85 + 0.15 * Math.sin(t * 2.0));
    this.display.material.opacity = U.fanGlow.value;
    this.outline.visible = U.uAlpha.value > 0.002;
    this.cage.visible = U.cageAlpha.value > 0.002;
    this.cage.rotation.y = (1 - U.cageReveal.value) * 0.6;
    this.cage.scale.setScalar(0.8 + 0.2 * U.cageReveal.value);
    this.fan.rotation.z -= dt * (1.4 + this.hovering * 2.5);

    // particles plexus
    const pp = U.particlesProgress.value, pa = U.particlesAlpha.value;
    this.pPoints.visible = this.pLines.visible = pa > 0.002 && pp > 0;
    if (this.pPoints.visible) {
      const P = this.pPoints.geometry.attributes.position, L = this.pLines.geometry.attributes.position;
      const tmp = new THREE.Vector3();
      for (let i = 0; i < this.pStart.length; i++) { tmp.lerpVectors(this.pStart[i], this.pEnd[i], pp); P.setXYZ(i, tmp.x, tmp.y, tmp.z); }
      for (let k = 0; k < this.pPairs.length; k++) { const i = this.pPairs[k]; L.setXYZ(k, P.getX(i), P.getY(i), P.getZ(i)); }
      P.needsUpdate = L.needsUpdate = true;
      this.pPoints.material.opacity = pa; this.pLines.material.opacity = pa * 0.45 * pp;
    }

    // snow / smoke
    this.snowMat.uniforms.uTime.value = t;
    this.snowMat.uniforms.uPx.value = pxScale(this.camera);
    this.smokes.forEach((sp) => {
      const d = sp.userData;
      sp.position.x = d.base.x + Math.sin(t * d.sp + d.ph) * 1.5;
      sp.position.z = d.base.z + Math.cos(t * d.sp * 0.7 + d.ph) * 1.2;
      sp.material.opacity = d.op * U.smokeAlpha.value;
      sp.material.rotation = t * 0.02 + d.ph;
    });
    // fog thickens and clouds rise as the camera pulls away (scroll out)
    const out = fit(this.progress, 0.55, 0.95, 0, 1);
    this.scene.fog.density = 0.0075 + out * 0.03;
    this.clouds.forEach((c, i) => { c.material.opacity = out * 0.55; c.position.y = -2.5 + out * 3 + (i % 3) * 0.4; });

    this.updateBlocks(dt);
  }

  updateBlocks(dt) {
    const unit = this.unit, inst = this.inst, t = Clock.time;
    // pointer hit
    let target = 0;
    if (Pointer.moved && this.introWeight.value > 0.6) {
      this.raycaster.setFromCamera({ x: Pointer.nx, y: Pointer.ny }, this.camera);
      const h = this.raycaster.intersectObject(this.hit, false)[0];
      if (h) { this.unitGroup.worldToLocal(this.hitPoint.copy(h.point)); target = 1; }
    }
    this.hovering = lerpFPS(this.hovering, target, target ? 0.08 : 0.04);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), qr = new THREE.Quaternion();
    const labels = [];
    unit.blocks.forEach((b, i) => {
      const d = b.pos.distanceTo(this.hitPoint);
      let f = smoothstep(1.7, 0.2, d) * this.hovering;
      // idle breathing wave travelling up the unit (keeps the scene alive without a pointer, like the reference)
      const wave = Math.pow(Math.max(0, Math.sin(t * 0.9 - b.pos.y * 1.4 + b.seed * 2.0)), 14) * 0.55;
      const idle = wave * smoothstep(0.8, 2.4, b.pos.y) * (1 - this.hovering * 0.7);
      const goal = Math.max(f, idle);
      // spring
      const k = 90, c = 13;
      b.vel += ((goal - b.disp) * k - b.vel * c) * Math.min(dt, 0.05);
      b.disp += b.vel * Math.min(dt, 0.05);
      const dsp = b.disp * 0.42;
      p.copy(b.pos).addScaledVector(b.normal, dsp);
      qr.setFromAxisAngle(b.axis, b.disp * 0.35);
      q.copy(b.quat).multiply(qr);
      m4.compose(p, q, b.size);
      inst.setMatrixAt(i, m4);
      this.aGlow.setX(i, Math.min(1.4, b.disp * 1.8));
      if (b.disp > 0.35) labels.push({ i, f: b.disp, p: p.clone() });
    });
    inst.instanceMatrix.needsUpdate = true;
    this.aGlow.needsUpdate = true;
    // labels: up to 4 most displaced blocks
    labels.sort((a, b) => b.f - a.f);
    this.labels = labels.slice(0, 4).map((l) => {
      const w = l.p.clone().applyMatrix4(this.unitGroup.matrixWorld).project(this.camera);
      return { x: (w.x * 0.5 + 0.5) * Screen.w, y: (-w.y * 0.5 + 0.5) * Screen.h, text: unit.blocks[l.i].label + '°', a: clamp((l.f - 0.35) * 3, 0, 1) };
    });
  }
}
