// CONTATO — vertical dive through three segmented ice rings (portals) into a round room where a
// particle sculpture floats over a pedestal (reference: "entry" scene). Timeline values: spec.md › ENTRY.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ScrollScene, Screen, Pointer, pxScale } from '../core.js';
import { Timeline, Clock, fit, clamp, lerpFPS, ease, smoothstep, tween } from '../anim.js';
import { makeSmokeTexture, makeDotTexture, makeFbmTexture, makeCrackTexture, mulberry32 } from '../textures.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Portal } from './portal.js';

const ROOM_Y = -10.3;
const ROOM_S = 1.0;   // room scale (reference sculpture ≈0.56 u tall seen from 1.5–3 u)
const RING_S = 0.17;  // portal ring scale (outer radius ≈0.3 u)

// ---- particle target shapes ----
function shapeMail() {
  const parts = [];
  parts.push(new RoundedBoxGeometry(1.5, 1.0, 0.16, 3, 0.05));
  const f1 = new THREE.BoxGeometry(0.95, 0.06, 0.05); f1.rotateZ(-0.6); f1.translate(-0.37, 0.2, 0.1); parts.push(f1);
  const f2 = new THREE.BoxGeometry(0.95, 0.06, 0.05); f2.rotateZ(0.6); f2.translate(0.37, 0.2, 0.1); parts.push(f2);
  const at = new THREE.TorusGeometry(0.22, 0.05, 6, 24); at.translate(0, -0.18, 0.1); parts.push(at);
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  g.translate(0, 0.2, 0);
  return g;
}
// ---- icon shapes drawn on a canvas and sampled as a thin 3D slab of "snow" particles ----
const WA_PATHS = [
  'M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 6.9L3.2 29l6.5-1.7c1.9 1 4.1 1.6 6.3 1.6 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.6c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.7-.3-.4c-1.1-1.7-1.7-3.7-1.7-5.8C5.1 9.9 10 5.2 16 5.2s10.9 4.7 10.9 10.6S22 26.6 16 26.6z',
  'M22.1 18.6c-.3-.2-2-1-2.3-1.1-.3-.1-.5-.2-.7.2-.2.3-.9 1.1-1.1 1.3-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.7-1.7-1-.9-1.7-2-1.9-2.3-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.5c-.3-.7-.6-.6-.8-.6h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.3 1.4 3.5c.2.2 2.4 3.7 5.9 5.1 2.9 1.1 3.5.9 4.1.8.6-.1 2-.8 2.3-1.6.3-.8.3-1.5.2-1.6-.1-.2-.3-.3-.6-.4z',
];
function drawWhatsApp(g) {
  g.save(); g.translate(16, 16); g.scale(15, 15);
  WA_PATHS.forEach((d) => g.fill(new Path2D(d)));
  g.restore();
}
function drawInstagram(g) {
  g.lineWidth = 40; g.strokeStyle = '#fff'; g.fillStyle = '#fff';
  const r = 112, x0 = 76, y0 = 76, w = 360;
  g.beginPath();
  g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + w, r); g.arcTo(x0 + w, y0 + w, x0, y0 + w, r);
  g.arcTo(x0, y0 + w, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath(); g.stroke();
  g.beginPath(); g.arc(256, 256, 88, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(352, 160, 26, 0, Math.PI * 2); g.fill();
}
function sampleIcon(draw, count, seed, size = 1.55) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; draw(g);
  const data = g.getImageData(0, 0, S, S).data;
  const rnd = mulberry32(seed), out = new Float32Array(count * 3);
  let i = 0, guard = 0;
  while (i < count && guard++ < count * 400) {
    const x = rnd() * S, y = rnd() * S;
    if (data[((y | 0) * S + (x | 0)) * 4 + 3] < 128) continue;
    out[i * 3] = (x / S - 0.5) * size;
    out[i * 3 + 1] = -(y / S - 0.5) * size + 0.2;
    out[i * 3 + 2] = (rnd() - 0.5) * 0.16 * (0.6 + rnd() * 0.4);
    i++;
  }
  return out;
}

function samplePoints(geo, count, seed) {
  const mesh = new THREE.Mesh(geo);
  const sampler = new MeshSurfaceSampler(mesh).setRandomGenerator(mulberry32(seed)).build();
  const out = new Float32Array(count * 3), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) { sampler.sample(v); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
  return out;
}

export class ContactScene extends ScrollScene {
  constructor({ quality = 1, renderer = null } = {}) {
    super({ height: 5.5, fov: 25 });
    this.quality = quality;
    this.renderer = renderer;
    this.initialScrollAutocenter = 0.2;
    this.finalScrollAutocenter = 0.76;
    this.tp = new THREE.Vector3(0, 1.5, -2);
    this.tt = new THREE.Vector3(0, -2.5, -1);
    this.add = { upRotation: 0, upOriginal: 0 };
    this.cam = { fov: 22 };
    this.U = {
      particlesAlpha: { value: 0 }, initialGlow: { value: 1 }, showNoise: { value: 1 }, floorAlpha: { value: 0 },
      textAlpha: { value: 0 }, fieldAlpha: { value: 0 }, smokeAlpha: { value: 0 }, ambientAlpha: { value: 0 },
      uTime: { value: 0 }, uShapeA: { value: 0 }, uShapeB: { value: 0 }, uMorph: { value: 0 },
    };
    this.shapeIndex = 0;
    this.rig.displacement.set(0.07, 0.025);
    this.rig.shake.setScalar(0.02); this.rig.shakeSpeed.setScalar(0.25);
    this.rig.lerpPosition = 0.02 * 6; this.rig.lerpTarget = 0.015 * 6;
    this.build();
    this.buildTimeline();
  }

  build() {
    const s = this.scene;
    const rnd = mulberry32(77);
    s.background = new THREE.Color('#8f97a4');
    s.fog = new THREE.Fog('#8f97a4', 1.5, 8);
    s.add(new THREE.HemisphereLight('#eef3fa', '#4d5463', 0.8));
    const key = new THREE.DirectionalLight('#ffffff', 1.2); key.position.set(2, 8, 3); s.add(key);
    this.portalLight = new THREE.PointLight('#dfe9ff', 0, 4, 1.5); s.add(this.portalLight);

    // tunnel: inner frosted cylinder
    const fbm = makeFbmTexture(256, 12, 5, 4); fbm.repeat.set(3, 6);
    const tunnelMat = new THREE.MeshStandardMaterial({ color: '#c3c9d3', roughness: 0.9, side: THREE.BackSide, bumpMap: fbm, bumpScale: 4, transparent: true, opacity: 0.85 });
    this.tunnel = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 14, 48, 1, true), tunnelMat);
    this.tunnel.position.y = -1.5;

    // icy environment reflections for the portal stone
    if (this.renderer) {
      const pm = new THREE.PMREMGenerator(this.renderer);
      s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      s.environmentIntensity = 0.3;
      pm.dispose();
    }
    // portals (reference: shattered rings + forcefield); camera crosses portal i at progress ringTimes[i]
    const ringMat = new THREE.MeshPhysicalMaterial({ color: '#8f9aa9', roughness: 0.34, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.3, bumpMap: fbm, bumpScale: 0.9, envMapIntensity: 0.7 });
    const crack = makeCrackTexture(256);
    const ringTimes = [0.28, 0.375, 0.465];
    this.rings = []; this.fields = []; this.portals = [];
    this._ringTimes = ringTimes;
    ringTimes.forEach((pt, i) => {
      const portal = new Portal({ rnd, mat: ringMat, uTime: this.U.uTime, crackTex: crack });
      const r = portal.group;
      r.rotation.y = rnd() * 6;
      r.scale.setScalar(RING_S);
      s.add(r); this.rings.push(r); this.portals.push(portal);
      this.fields.push(portal.membrane);
    });

    // snow in the tunnel
    const NS = this.quality > 0.6 ? 900 : 450, sp = new Float32Array(NS * 3);
    for (let i = 0; i < NS; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 1.3; sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = -8 + rnd() * 12; sp[i * 3 + 2] = Math.sin(a) * r; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const dot = makeDotTexture();
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: dot, size: 0.012, color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }));
    s.add(this.snow);

    // ---- room ----
    const room = new THREE.Group(); room.position.y = ROOM_Y; room.scale.setScalar(ROOM_S); this.room = room; s.add(room);
    const floorMat = new THREE.ShaderMaterial({
      uniforms: { uAlpha: this.U.floorAlpha, uTime: this.U.uTime, tN: { value: fbm } },
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.0); }`,
      fragmentShader: `uniform float uAlpha, uTime; uniform sampler2D tN; varying vec2 vUv; varying vec3 vW;
        void main(){ float r = length(vW.xz); float n = texture2D(tN, vW.xz*0.25).r;
          vec3 base = mix(vec3(0.24,0.27,0.33), vec3(0.40,0.43,0.50), n);
          float rings = 0.0;
          for (int i=0;i<5;i++){ float rr = 0.55 + float(i)*0.6; rings += smoothstep(0.03, 0.0, abs(r-rr)) * (0.6 + 0.4*sin(uTime*1.2 + float(i))); }
          float rim = smoothstep(0.05, 0.0, abs(r-4.1))*2.0;
          vec3 c = base + vec3(0.75,0.85,1.0)*(rings*0.7 + rim);
          float a = uAlpha * smoothstep(4.6, 4.0, r);
          gl_FragColor = vec4(c, a); }`,
      transparent: true, depthWrite: false,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.6, 96), floorMat); floor.rotation.x = -Math.PI / 2; floor.renderOrder = -2; room.add(floor);
    this.floor = floor;
    const pedMat = new THREE.MeshStandardMaterial({ color: '#b7bec9', roughness: 0.55, metalness: 0.1, transparent: true, opacity: 0 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.08, 64), pedMat); ped.position.y = 0.04; room.add(ped); this.ped = ped;
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.006, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color('#7fb6ff').multiplyScalar(3), toneMapped: false, transparent: true, opacity: 0 }));
    pedRing.rotation.x = Math.PI / 2; pedRing.position.y = 0.082; room.add(pedRing); this.pedRing = pedRing;
    // ceiling ring light
    const ceil = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.05, 8, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(2.5), toneMapped: false, transparent: true, opacity: 0 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = 2.4; room.add(ceil); this.ceil = ceil;
    // frosted glass wall + text band
    const wallMat = new THREE.ShaderMaterial({
      uniforms: { uAlpha: this.U.textAlpha, tN: { value: fbm }, uTime: this.U.uTime },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float uAlpha, uTime; uniform sampler2D tN; varying vec2 vUv;
        void main(){ float n = texture2D(tN, vec2(vUv.x*4.0, vUv.y*2.0)).r;
          float v = smoothstep(0.0, 0.5, vUv.y);
          vec3 c = mix(vec3(0.27,0.31,0.38), vec3(0.50,0.54,0.61), v*0.7 + n*0.3);
          float band = smoothstep(0.02,0.0,abs(vUv.y-0.06))*0.6;
          gl_FragColor = vec4(c + band, uAlpha*0.92); }`,
      side: THREE.BackSide, transparent: true, depthWrite: false,
    });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 6, 96, 1, true), wallMat); wall.position.y = 2.9; wall.renderOrder = -3; room.add(wall);
    const tc = document.createElement('canvas'); tc.width = 4096; tc.height = 256;
    const tx = tc.getContext('2d'); tx.filter = 'blur(3px)'; tx.fillStyle = 'rgba(255,255,255,0.85)'; tx.font = '500 64px "IBM Plex Mono", monospace';
    const phrase = 'ZERO GRAU /// AR-CONDICIONADO NOVO /// SPLIT INVERTER /// CASSETE /// PISO-TETO /// GARANTIA DE FÁBRICA /// ';
    tx.fillText(phrase, 0, 90); tx.globalAlpha = 0.5; tx.fillText(phrase.split('').reverse().join(''), -400, 190);
    const ttex = new THREE.CanvasTexture(tc); ttex.colorSpace = THREE.SRGBColorSpace; ttex.wrapS = THREE.RepeatWrapping; ttex.repeat.x = 2;
    this.textCyl = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.9, 96, 1, true), new THREE.MeshBasicMaterial({ map: ttex, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false }));
    this.textCyl.position.y = 1.4; this.textCyl.renderOrder = -2; room.add(this.textCyl);
    // ground smoke
    const smokeTex = makeSmokeTexture(128, 9);
    this.smokes = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: '#eef2f8', transparent: true, opacity: 0, depthWrite: false }));
      const a = rnd() * 6.28, r = 1.2 + rnd() * 2.6;
      m.position.set(Math.cos(a) * r, 0.25 + rnd() * 0.3, Math.sin(a) * r); m.scale.set(3, 1.2, 1);
      m.userData = { a, r, sp: 0.05 + rnd() * 0.08, op: 0.2 + rnd() * 0.2 };
      room.add(m); this.smokes.push(m);
    }

    // ---- particle sculpture (container particles) ----
    const N = this.quality > 0.6 ? 30000 : 14000;
    // 0 = WhatsApp, 1 = Instagram (icons in snow), 2 = e-mail (unchanged)
    const shapes = [sampleIcon(drawWhatsApp, N, 10), sampleIcon(drawInstagram, N, 11), samplePoints(shapeMail(), N, 12)];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(shapes[0].slice(), 3));
    geo.setAttribute('aS0', new THREE.BufferAttribute(shapes[0], 3));
    geo.setAttribute('aS1', new THREE.BufferAttribute(shapes[1], 3));
    geo.setAttribute('aS2', new THREE.BufferAttribute(shapes[2], 3));
    const rr = new Float32Array(N); for (let i = 0; i < N; i++) rr[i] = rnd();
    geo.setAttribute('aR', new THREE.BufferAttribute(rr, 1));
    this.pMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this.U.uTime, uAlpha: this.U.particlesAlpha, uGlow: this.U.initialGlow, uNoise: this.U.showNoise, uA: this.U.uShapeA, uB: this.U.uShapeB, uMorph: this.U.uMorph, tDot: { value: dot }, uPx: { value: 500 } },
      vertexShader: `attribute vec3 aS0, aS1, aS2; attribute float aR; uniform float uTime, uNoise, uA, uB, uMorph, uPx, uGlow; varying float vA; varying float vG;
        vec3 pick(float k){ return k < 0.5 ? aS0 : (k < 1.5 ? aS1 : aS2); }
        vec3 curl(vec3 p){ return vec3(sin(p.y*3.1+uTime*0.9), sin(p.z*2.7+uTime*1.1), sin(p.x*3.3+uTime*0.8)); }
        void main(){
          float m = smoothstep(aR*0.5, aR*0.5+0.5, uMorph);
          vec3 p = mix(pick(uA), pick(uB), m);
          float scatter = sin(m*3.14159);
          p += curl(p*2.0 + aR*10.0) * (0.25*scatter + 0.02);
          // noisy glowing ball before the shape forms
          vec3 ball = normalize(p + vec3(aR-0.5, fract(aR*7.3)-0.5, fract(aR*13.1)-0.5)) * (0.25 + 0.2*fract(aR*91.0)) ;
          ball += curl(ball*4.0)*0.06;
          p = mix(p, ball, uNoise);
          vec4 mv = modelViewMatrix*vec4(p,1.0);
          gl_Position = projectionMatrix*mv;
          gl_PointSize = max(1.2, (0.005 + aR*0.005 + uGlow*0.003) * uPx / -mv.z);
          vA = 0.55 + aR*0.45; vG = uGlow;
        }`,
      fragmentShader: `uniform sampler2D tDot; uniform float uAlpha; varying float vA; varying float vG;
        void main(){ float a = texture2D(tDot, gl_PointCoord).a; if (a < 0.02) discard;
          vec3 snow = mix(vec3(0.62,0.71,0.84), vec3(0.93,0.96,1.0), vA);
          vec3 c = mix(snow, vec3(0.85,0.93,1.0)*1.5, vG);
          gl_FragColor = vec4(c, min(1.0, a*vA*1.4)*uAlpha); }`,
      transparent: true, depthWrite: false,
    });
    this.particles = new THREE.Points(geo, this.pMat);
    this.particles.frustumCulled = false;
    this.particles.renderOrder = 10;
    this.particles.position.y = 0.34; this.particles.scale.setScalar(0.38);
    room.add(this.particles);
  }

  buildTimeline() {
    const tl = new Timeline(), tp = this.tp, tt = this.tt, A = this.add, U = this.U;
    tl.to(tp, { z: 0, x: 0 }, { duration: 2.5, ease: 'power2.out' }, 0);
    tl.to(tt, { z: 0, x: 0 }, { duration: 2.5, ease: 'power2.out' }, 0);
    tl.to(tp, { y: -9.83 }, { duration: 7, ease: 'entry_ease_3' }, 0.2);
    tl.to(tt, { y: -10 }, { duration: 3, ease: 'power1.inOut' }, 0.2);
    tl.to(tt, { y: -9.81 }, { duration: 2.5, ease: 'power1.inOut' }, 3.2);
    tl.to(A, { upRotation: Math.PI }, { duration: 5.25, ease: 'power3.inOut' }, 1);
    tl.to(A, { upOriginal: 1 }, { duration: 3.7, ease: 'entry_ease' }, 3.5);
    tl.to(tp, { z: -1.5 }, { duration: 3.7, ease: 'entry_ease' }, 3.5);
    tl.to(tp, { z: -3 }, { duration: 2, ease: 'entry_ease_2' }, 7.2);
    tl.set(this.cam, { fov: 22 }, 0);
    tl.to(this.cam, { fov: 30 }, { duration: 7.2, ease: 'power1.inOut' }, 0);
    tl.to(tt, { y: -10.35 }, { duration: 2, ease: 'power2.in' }, 7.2);
    tl.fromTo(U.particlesAlpha, { value: 0 }, { value: 1 }, { duration: 2.5, ease: 'power2.inOut' }, 1.5);
    tl.fromTo(U.initialGlow, { value: 1 }, { value: 0 }, { duration: 1, ease: 'power1.inOut' }, 3.9);
    tl.fromTo(U.showNoise, { value: 1 }, { value: 0 }, { duration: 1.5, ease: 'power1.inOut' }, 3.5);
    tl.fromTo(U.floorAlpha, { value: 0 }, { value: 1 }, { duration: 5, ease: 'power2.out' }, 3.4);
    tl.fromTo(U.textAlpha, { value: 0 }, { value: 1 }, { duration: 2, ease: 'power2.inOut' }, 4.5);
    tl.fromTo(U.fieldAlpha, { value: 0 }, { value: 1 }, { duration: 2, ease: 'power2.inOut' }, 4);
    tl.fromTo(U.smokeAlpha, { value: 0 }, { value: 1 }, { duration: 3, ease: 'power2.out' }, 4.4);
    tl.fromTo(U.ambientAlpha, { value: 0 }, { value: 1 }, { duration: 3, ease: 'power2.out' }, 4.4);
    this.timeline = tl;
    this.tlDuration = tl.duration; // 9.2
    // ring heights = camera height when the camera crosses each portal
    this._ringTimes.forEach((pt, i) => {
      tl.seek(pt * this.tlDuration);
      this.rings[i].position.y = tp.y - 0.35;
    });
    tl.time = -1; tl.seek(0);
  }

  setShape(i) {
    if (i === this.shapeIndex && this.U.uMorph.value >= 1) return;
    this.U.uShapeA.value = this.shapeIndex;
    this.U.uShapeB.value = i;
    this.U.uMorph.value = 0;
    this.shapeIndex = i;
    tween(this.U.uMorph, { value: 1 }, { duration: 1.6, ease: 'power2.inOut' });
  }

  update(dt) {
    const p = this.progress, t = Clock.time, U = this.U;
    U.uTime.value = t;
    this.timeline.progress(p);
    const tl = this.timeline;
    // visibility windows (reference: rings < .34/.43/.52, fields .1-.34 / .25-.43 / .36-.52, tunnel < .52, room ring > .53)
    const ringEnd = [0.34, 0.43, 0.52], fStart = [0.1, 0.25, 0.36];
    let near = Infinity;
    this.portals.forEach((po, i) => {
      const r = this.rings[i];
      r.visible = p < ringEnd[i];
      r.rotation.y += dt * 0.05 * (i % 2 ? 1 : -1);
      const d = this._ringTimes[i] - p;               // >0 while approaching
      near = Math.min(near, Math.abs(d));
      // glow builds up while approaching (wider window before the crossing than after)
      const prox = d >= 0 ? ease('power2.in', fit(d, 0.09, 0, 0, 1)) : ease('power2.out', fit(-d, 0.03, 0, 0, 1));
      po.U.uAlpha.value = i === 0 ? 1 : smoothstep(fStart[i] - 0.1, fStart[i], p);
      po.U.uCross.value = fit(Math.abs(d), 0.004, 0.02, 0, 1); // fade the membrane right at the crossing
      if (r.visible) po.update(prox, t, dt);
    });
    this.portalLight.intensity = ease('power2.out', fit(near, 0, 0.05, 1, 0)) * 0.6;
    this.scene.fog.far = p < 0.5 ? 4.2 : 9;
    this.portalLight.position.copy(this.tp).add(new THREE.Vector3(0, -0.6, 0));
    this.tunnel.visible = this.snow.visible = p < 0.52;
    // room parts appear late; the particle seed (child of the room) is visible all the way down the tunnel
    this.room.children.forEach((ch) => { if (ch !== this.particles) ch.visible = p > 0.4; });
    this.ceil.material.opacity = U.floorAlpha.value;
    this.ped.material.opacity = U.floorAlpha.value;
    this.pedRing.material.opacity = U.floorAlpha.value;
    this.textCyl.material.opacity = U.textAlpha.value * 0.55;
    this.textCyl.rotation.y = t * 0.03;
    this.smokes.forEach((m) => { const d = m.userData; d.a += dt * d.sp; m.position.x = Math.cos(d.a) * d.r; m.position.z = Math.sin(d.a) * d.r; m.material.opacity = d.op * U.smokeAlpha.value; });
    const sp = this.snow.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) { let y = sp.getY(i) + dt * 0.6; if (y > 4) y -= 12; sp.setY(i, y); }
    sp.needsUpdate = true;

    // particles: before the room, the glowing seed rides just ahead of the camera down the tunnel
    // flat icons sway towards the camera instead of spinning edge-on
    this.particles.rotation.y = Math.sin(t * 0.55) * 0.55 + Pointer.sx * 0.3;
    // lies facing up while the camera looks down the shaft, stands up as the camera levels out
    this.particles.rotation.x = -(1 - this.add.upOriginal) * Math.PI / 2 + Math.sin(t * 0.37) * 0.08;
    this.pMat.uniforms.uPx.value = pxScale(this.camera);
    // in the tunnel the seed is a small glowing core far below the camera, then it lands on the pedestal
    const land = smoothstep(0.38, 0.55, p);
    const seedY = (Math.max(ROOM_Y + 0.37, this.tp.y - 3.2) - ROOM_Y) / ROOM_S;
    this.particles.position.y = THREE.MathUtils.lerp(seedY, 0.34, land);
    this.particles.scale.setScalar(THREE.MathUtils.lerp(0.16, 0.38, land));

    // camera
    this.rig.basePosition.copy(this.tp);
    this.rig.baseTarget.copy(this.tt);
    const ur = this.add.upRotation;
    const look = new THREE.Vector3(Math.sin(ur), 0, -Math.cos(ur));
    this.rig.up.copy(look.lerp(new THREE.Vector3(0, 1, 0), this.add.upOriginal).normalize());
    this.camera.fov = this.cam.fov;
    this.camera.zoom = Math.min(1, Screen.aspect * 1.25);
    this.camera.updateProjectionMatrix();
    this.rig.update();
    this.contactVisible = this.visible && p > 0.68 && p < 0.86;
  }
}
